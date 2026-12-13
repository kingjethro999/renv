package commands

import (
	"errors"
	"fmt"
	"os"
	"strings"

	"github.com/kingjethro999/renv/cli/internal/api"
	"github.com/kingjethro999/renv/cli/internal/config"
	"github.com/kingjethro999/renv/cli/internal/crypto"
	"github.com/kingjethro999/renv/cli/internal/prompt"
)

func loadClient(serverOverride string) (*api.Client, *config.Credentials, error) {
	creds, err := config.LoadCredentials()
	if err != nil {
		return nil, nil, err
	}
	srv := config.ResolveServer(serverOverride, nil, creds)
	return api.NewClient(srv, creds.Token), creds, nil
}

func loadWorkspaceAndClient(serverOverride string) (string, *config.WorkspaceConfig, *api.Client, error) {
	cwd, err := os.Getwd()
	if err != nil {
		return "", nil, nil, err
	}
	ws, err := config.LoadWorkspace(cwd)
	if err != nil {
		return "", nil, nil, err
	}
	creds, err := config.LoadCredentials()
	if err != nil {
		return "", nil, nil, err
	}
	srv := config.ResolveServer(serverOverride, ws, creds)
	return cwd, ws, api.NewClient(srv, creds.Token), nil
}

func resolveRepo(client *api.Client, ref string) (*api.Repo, error) {
	repos, err := client.ListRepos()
	if err != nil {
		return nil, err
	}
	short := ref
	if idx := strings.LastIndex(ref, "/"); idx >= 0 {
		short = ref[idx+1:]
	}
	for _, r := range repos {
		if r.ID == ref || r.Slug == ref || r.Slug == short || r.Name == ref {
			copy := r
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("repository %q not found or not accessible", ref)
}

func unlockRepoDEK(client *api.Client, repoID string) ([]byte, error) {
	me, err := client.GetMe()
	if err != nil {
		return nil, err
	}
	if !me.Vault.Setup || me.Vault.WrappedVaultKey == "" {
		return nil, errors.New("vault is not set up yet; visit the web app or run 'renv init'")
	}

	pass, err := prompt.Passphrase("Vault passphrase: ")
	if err != nil {
		return nil, err
	}
	vaultDEK, err := crypto.UnlockVault(pass, me.Vault.WrappedVaultKey)
	if err != nil {
		return nil, err
	}

	detail, err := client.GetRepo(repoID)
	if err != nil {
		return nil, err
	}

	switch detail.Access {
	case "owner":
		return crypto.UnwrapRepoKey(detail.Repository.WrappedKey, vaultDEK)
	case "share":
		if detail.ShareWrappedKey == "" || detail.SharerID == "" || me.Vault.Identity.WrappedIdentityKey == "" {
			return nil, errors.New("shared key envelope is incomplete")
		}
		priv, err := crypto.UnwrapIdentityPrivate(me.Vault.Identity.WrappedIdentityKey, vaultDEK)
		if err != nil {
			return nil, err
		}
		sharerPub, err := client.GetPublicKey(detail.SharerID)
		if err != nil {
			return nil, err
		}
		return crypto.UnwrapForRecipient(detail.ShareWrappedKey, priv, sharerPub)
	default:
		return nil, errors.New("no repository key has been shared to your identity yet")
	}
}
