package crypto

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"errors"
	"fmt"
	"io"
	"strings"
)

const (
	PBKDF2Iterations = 600_000
	IVBytes          = 12
	TagBytes         = 16
	ShareAAD         = "renv:share:v1"
)

var b64 = base64.RawURLEncoding

func randomBytes(n int) ([]byte, error) {
	buf := make([]byte, n)
	if _, err := io.ReadFull(rand.Reader, buf); err != nil {
		return nil, err
	}
	return buf, nil
}

func GenerateSalt() (string, error) {
	b, err := randomBytes(16)
	if err != nil {
		return "", err
	}
	return b64.EncodeToString(b), nil
}

func GenerateDEK() ([]byte, error) {
	return randomBytes(32)
}

func DeriveKEK(passphrase string, saltB64 string) ([]byte, error) {
	salt, err := b64.DecodeString(saltB64)
	if err != nil {
		return nil, fmt.Errorf("invalid salt encoding: %w", err)
	}
	return pbkdf2.Key(sha256.New, passphrase, salt, PBKDF2Iterations, 32)
}

func sealAESGCM(key, plaintext, aad []byte) (iv, tag, ct []byte, err error) {
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, nil, nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, nil, nil, err
	}
	iv, err = randomBytes(IVBytes)
	if err != nil {
		return nil, nil, nil, err
	}
	sealed := gcm.Seal(nil, iv, plaintext, aad)
	if len(sealed) < TagBytes {
		return nil, nil, nil, errors.New("unexpected sealed ciphertext length")
	}
	ct = sealed[:len(sealed)-TagBytes]
	tag = sealed[len(sealed)-TagBytes:]
	return iv, tag, ct, nil
}

func openAESGCM(key, iv, tag, ct, aad []byte) ([]byte, error) {
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	combined := make([]byte, 0, len(ct)+len(tag))
	combined = append(combined, ct...)
	combined = append(combined, tag...)
	return gcm.Open(nil, iv, combined, aad)
}

// SetupVault derives a KEK from passphrase, generates a random 256-bit vault DEK,
// and wraps it as v1$salt$iv$tag$ct.
func SetupVault(passphrase string) (salt, wrappedVaultKey string, dek []byte, err error) {
	salt, err = GenerateSalt()
	if err != nil {
		return "", "", nil, err
	}
	kek, err := DeriveKEK(passphrase, salt)
	if err != nil {
		return "", "", nil, err
	}
	dek, err = GenerateDEK()
	if err != nil {
		return "", "", nil, err
	}
	iv, tag, ct, err := sealAESGCM(kek, dek, nil)
	if err != nil {
		return "", "", nil, err
	}
	wrappedVaultKey = strings.Join([]string{
		"v1",
		salt,
		b64.EncodeToString(iv),
		b64.EncodeToString(tag),
		b64.EncodeToString(ct),
	}, "$")
	return salt, wrappedVaultKey, dek, nil
}

// UnlockVault unwraps v1$salt$iv$tag$ct using the passphrase.
func UnlockVault(passphrase, wrappedVaultKey string) ([]byte, error) {
	parts := strings.Split(wrappedVaultKey, "$")
	if len(parts) != 5 || parts[0] != "v1" {
		return nil, errors.New("invalid wrapped vault key format")
	}
	salt := parts[1]
	iv, err := b64.DecodeString(parts[2])
	if err != nil {
		return nil, err
	}
	tag, err := b64.DecodeString(parts[3])
	if err != nil {
		return nil, err
	}
	ct, err := b64.DecodeString(parts[4])
	if err != nil {
		return nil, err
	}
	kek, err := DeriveKEK(passphrase, salt)
	if err != nil {
		return nil, err
	}
	dek, err := openAESGCM(kek, iv, tag, ct, nil)
	if err != nil {
		return nil, errors.New("incorrect vault passphrase")
	}
	return dek, nil
}

func wrap4(raw, kek []byte, prefix string, aad []byte) (string, error) {
	iv, tag, ct, err := sealAESGCM(kek, raw, aad)
	if err != nil {
		return "", err
	}
	return strings.Join([]string{
		prefix,
		b64.EncodeToString(iv),
		b64.EncodeToString(tag),
		b64.EncodeToString(ct),
	}, "$"), nil
}

func unwrap4(wrapped string, kek []byte, expectedPrefix string, aad []byte) ([]byte, error) {
	parts := strings.Split(wrapped, "$")
	if len(parts) != 4 || parts[0] != expectedPrefix {
		return nil, errors.New("invalid wrapped key format")
	}
	iv, err := b64.DecodeString(parts[1])
	if err != nil {
		return nil, err
	}
	tag, err := b64.DecodeString(parts[2])
	if err != nil {
		return nil, err
	}
	ct, err := b64.DecodeString(parts[3])
	if err != nil {
		return nil, err
	}
	return openAESGCM(kek, iv, tag, ct, aad)
}

func WrapRepoKey(repoDEK, vaultDEK []byte) (string, error) {
	return wrap4(repoDEK, vaultDEK, "v1", nil)
}

func UnwrapRepoKey(wrapped string, vaultDEK []byte) ([]byte, error) {
	return unwrap4(wrapped, vaultDEK, "v1", nil)
}

func GenerateIdentityKeyPair() (publicKeySpki string, privateKey *ecdh.PrivateKey, err error) {
	priv, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		return "", nil, err
	}
	spki, err := x509.MarshalPKIXPublicKey(priv.PublicKey())
	if err != nil {
		return "", nil, err
	}
	return b64.EncodeToString(spki), priv, nil
}

func WrapIdentityPrivate(priv *ecdh.PrivateKey, vaultDEK []byte) (string, error) {
	pkcs8, err := x509.MarshalPKCS8PrivateKey(priv)
	if err != nil {
		return "", err
	}
	return wrap4(pkcs8, vaultDEK, "v1", nil)
}

func UnwrapIdentityPrivate(wrapped string, vaultDEK []byte) (*ecdh.PrivateKey, error) {
	pkcs8, err := unwrap4(wrapped, vaultDEK, "v1", nil)
	if err != nil {
		return nil, err
	}
	parsed, err := x509.ParsePKCS8PrivateKey(pkcs8)
	if err != nil {
		return nil, err
	}
	switch k := parsed.(type) {
	case *ecdh.PrivateKey:
		return k, nil
	case *ecdsa.PrivateKey:
		return k.ECDH()
	default:
		return nil, errors.New("unexpected private key type")
	}
}

func deriveSharedKey(ownPrivate *ecdh.PrivateKey, peerPublicSpkiB64 string) ([]byte, error) {
	spki, err := b64.DecodeString(peerPublicSpkiB64)
	if err != nil {
		return nil, err
	}
	parsed, err := x509.ParsePKIXPublicKey(spki)
	if err != nil {
		return nil, err
	}
	var peerPub *ecdh.PublicKey
	switch k := parsed.(type) {
	case *ecdh.PublicKey:
		peerPub = k
	case *ecdsa.PublicKey:
		peerPub, err = k.ECDH()
		if err != nil {
			return nil, err
		}
	default:
		return nil, errors.New("unexpected peer public key type")
	}
	return ownPrivate.ECDH(peerPub)
}

func WrapForRecipient(repoDEK []byte, ownPrivate *ecdh.PrivateKey, peerPublicSpkiB64 string) (string, error) {
	shared, err := deriveSharedKey(ownPrivate, peerPublicSpkiB64)
	if err != nil {
		return "", err
	}
	return wrap4(repoDEK, shared, "s1", []byte(ShareAAD))
}

func UnwrapForRecipient(wrapped string, ownPrivate *ecdh.PrivateKey, peerPublicSpkiB64 string) ([]byte, error) {
	shared, err := deriveSharedKey(ownPrivate, peerPublicSpkiB64)
	if err != nil {
		return nil, err
	}
	return unwrap4(wrapped, shared, "s1", []byte(ShareAAD))
}

func FieldAAD(repoID, branch, environment, name string) string {
	return fmt.Sprintf("renv:v1:repo:%s:%s:%s:%s", repoID, branch, environment, name)
}

func EncryptField(plaintext string, dek []byte, aad string) (string, error) {
	iv, tag, ct, err := sealAESGCM(dek, []byte(plaintext), []byte(aad))
	if err != nil {
		return "", err
	}
	return strings.Join([]string{
		"enc:v1",
		b64.EncodeToString(iv),
		b64.EncodeToString(tag),
		b64.EncodeToString(ct),
	}, "$"), nil
}

func DecryptField(encoded string, dek []byte, aad string) (string, error) {
	parts := strings.Split(encoded, "$")
	if len(parts) != 4 || parts[0] != "enc:v1" {
		return "", errors.New("invalid encrypted field format")
	}
	iv, err := b64.DecodeString(parts[1])
	if err != nil {
		return "", err
	}
	tag, err := b64.DecodeString(parts[2])
	if err != nil {
		return "", err
	}
	ct, err := b64.DecodeString(parts[3])
	if err != nil {
		return "", err
	}
	plain, err := openAESGCM(dek, iv, tag, ct, []byte(aad))
	if err != nil {
		return "", err
	}
	return string(plain), nil
}
