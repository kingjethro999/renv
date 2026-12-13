package crypto

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

func TestVaultRepoFieldAndSharingRoundtrip(t *testing.T) {
	pass := "correct horse battery staple"
	salt, wrappedVault, dek, err := SetupVault(pass)
	if err != nil {
		t.Fatalf("SetupVault: %v", err)
	}
	if salt == "" || !strings.HasPrefix(wrappedVault, "v1$") {
		t.Fatalf("unexpected wrapped vault key format: %s", wrappedVault)
	}

	if _, err := UnlockVault("wrong passphrase", wrappedVault); err == nil {
		t.Fatal("expected error for wrong passphrase")
	}

	unlocked, err := UnlockVault(pass, wrappedVault)
	if err != nil {
		t.Fatalf("UnlockVault: %v", err)
	}
	if string(unlocked) != string(dek) {
		t.Fatal("unlocked DEK mismatch")
	}

	repoDEK, err := GenerateDEK()
	if err != nil {
		t.Fatalf("GenerateDEK: %v", err)
	}
	wrappedRepo, err := WrapRepoKey(repoDEK, unlocked)
	if err != nil {
		t.Fatalf("WrapRepoKey: %v", err)
	}
	unwrappedRepo, err := UnwrapRepoKey(wrappedRepo, unlocked)
	if err != nil {
		t.Fatalf("UnwrapRepoKey: %v", err)
	}

	aad := FieldAAD("repo-1", "main", "production", "DATABASE_URL")
	ct, err := EncryptField("postgres://secret-value", unwrappedRepo, aad)
	if err != nil {
		t.Fatalf("EncryptField: %v", err)
	}
	plain, err := DecryptField(ct, unwrappedRepo, aad)
	if err != nil || plain != "postgres://secret-value" {
		t.Fatalf("DecryptField mismatch: got %q, err %v", plain, err)
	}

	if _, err := DecryptField(ct, unwrappedRepo, FieldAAD("repo-1", "main", "production", "OTHER")); err == nil {
		t.Fatal("expected AAD mismatch to fail")
	}

	pubA, privA, err := GenerateIdentityKeyPair()
	if err != nil {
		t.Fatalf("GenerateIdentityKeyPair A: %v", err)
	}
	pubB, privB, err := GenerateIdentityKeyPair()
	if err != nil {
		t.Fatalf("GenerateIdentityKeyPair B: %v", err)
	}
	wrappedPrivA, err := WrapIdentityPrivate(privA, unlocked)
	if err != nil {
		t.Fatalf("WrapIdentityPrivate: %v", err)
	}
	unwrappedPrivA, err := UnwrapIdentityPrivate(wrappedPrivA, unlocked)
	if err != nil {
		t.Fatalf("UnwrapIdentityPrivate: %v", err)
	}
	shareBlob, err := WrapForRecipient(repoDEK, unwrappedPrivA, pubB)
	if err != nil {
		t.Fatalf("WrapForRecipient: %v", err)
	}
	repoKeyForB, err := UnwrapForRecipient(shareBlob, privB, pubA)
	if err != nil {
		t.Fatalf("UnwrapForRecipient: %v", err)
	}
	plainB, err := DecryptField(ct, repoKeyForB, aad)
	if err != nil || plainB != "postgres://secret-value" {
		t.Fatalf("DecryptField via shared key failed: %q (%v)", plainB, err)
	}
}

type interopInput struct {
	Passphrase      string `json:"passphrase"`
	WrappedVaultKey string `json:"wrappedVaultKey"`
	WrappedRepoKey  string `json:"wrappedRepoKey"`
	WrappedPrivA    string `json:"wrappedPrivA"`
	PubA            string `json:"pubA"`
	PubB            string `json:"pubB"`
	WrappedPrivB    string `json:"wrappedPrivB"`
	ShareWrapped    string `json:"shareWrapped"`
	Ciphertext      string `json:"ciphertext"`
	RepoID          string `json:"repoId"`
	Branch          string `json:"branch"`
	Environment     string `json:"environment"`
	VarName         string `json:"varName"`
	ExpectedPlain   string `json:"expectedPlain"`
	VaultBPass      string `json:"vaultBPass"`
	WrappedVaultB   string `json:"wrappedVaultB"`
}

// TestWebCryptoInterop verifies byte-level compatibility with src/lib/vault.ts
// when invoked from scripts/test_cli_interop.mjs.
func TestWebCryptoInterop(t *testing.T) {
	inPath := os.Getenv("RENV_INTEROP_IN")
	outPath := os.Getenv("RENV_INTEROP_OUT")
	if inPath == "" || outPath == "" {
		t.Skip("RENV_INTEROP_IN/OUT not set")
	}

	raw, err := os.ReadFile(inPath)
	if err != nil {
		t.Fatalf("read interop input: %v", err)
	}
	var in interopInput
	if err := json.Unmarshal(raw, &in); err != nil {
		t.Fatalf("decode interop input: %v", err)
	}

	vaultDEK, err := UnlockVault(in.Passphrase, in.WrappedVaultKey)
	if err != nil {
		t.Fatalf("UnlockVault from Node: %v", err)
	}
	repoDEK, err := UnwrapRepoKey(in.WrappedRepoKey, vaultDEK)
	if err != nil {
		t.Fatalf("UnwrapRepoKey from Node: %v", err)
	}
	aad := FieldAAD(in.RepoID, in.Branch, in.Environment, in.VarName)
	plain, err := DecryptField(in.Ciphertext, repoDEK, aad)
	if err != nil {
		t.Fatalf("DecryptField from Node: %v", err)
	}
	if plain != in.ExpectedPlain {
		t.Fatalf("plaintext mismatch: got %q want %q", plain, in.ExpectedPlain)
	}

	vaultB, err := UnlockVault(in.VaultBPass, in.WrappedVaultB)
	if err != nil {
		t.Fatalf("UnlockVault B: %v", err)
	}
	privB, err := UnwrapIdentityPrivate(in.WrappedPrivB, vaultB)
	if err != nil {
		t.Fatalf("UnwrapIdentityPrivate B: %v", err)
	}
	sharedRepoDEK, err := UnwrapForRecipient(in.ShareWrapped, privB, in.PubA)
	if err != nil {
		t.Fatalf("UnwrapForRecipient from Node: %v", err)
	}
	plainShared, err := DecryptField(in.Ciphertext, sharedRepoDEK, aad)
	if err != nil || plainShared != in.ExpectedPlain {
		t.Fatalf("DecryptField via Node ECDH share failed: %q (%v)", plainShared, err)
	}

	// Now produce Go-encrypted artifacts for Node to verify back.
	goCipher, err := EncryptField("from-go-cli-secret-99", repoDEK, aad)
	if err != nil {
		t.Fatalf("EncryptField in Go: %v", err)
	}
	goPub, goPriv, err := GenerateIdentityKeyPair()
	if err != nil {
		t.Fatalf("GenerateIdentityKeyPair in Go: %v", err)
	}
	goWrappedPriv, err := WrapIdentityPrivate(goPriv, vaultDEK)
	if err != nil {
		t.Fatalf("WrapIdentityPrivate in Go: %v", err)
	}
	goShareForB, err := WrapForRecipient(repoDEK, goPriv, in.PubB)
	if err != nil {
		t.Fatalf("WrapForRecipient in Go: %v", err)
	}

	outBytes, _ := json.Marshal(map[string]string{
		"goCipher":      goCipher,
		"goPub":         goPub,
		"goWrappedPriv": goWrappedPriv,
		"goShareForB":   goShareForB,
	})
	if err := os.WriteFile(outPath, outBytes, 0o600); err != nil {
		t.Fatalf("write interop output: %v", err)
	}
}
