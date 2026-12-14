package commands

import (
	"errors"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/kingjethro999/renv/cli/internal/api"
	"github.com/kingjethro999/renv/cli/internal/config"
	"github.com/kingjethro999/renv/cli/internal/crypto"
	"github.com/kingjethro999/renv/cli/internal/detect"
	"github.com/kingjethro999/renv/cli/internal/prompt"
)

func Init(args []string) error {
	fs := flag.NewFlagSet("init", flag.ContinueOnError)
	repoFlag := fs.String("repo", "", "Repository name or slug")
	branchFlag := fs.String("branch", "main", "Initial branch")
	envFlag := fs.String("env", "development", "Initial environment")
	serverFlag := fs.String("server", "", "Renv server base URL")
	yesFlag := fs.Bool("yes", false, "Accept detected non-sensitive files without prompting")
	if err := fs.Parse(args); err != nil {
		return err
	}

	cwd, err := os.Getwd()
	if err != nil {
		return err
	}
	client, creds, err := loadClient(*serverFlag)
	if err != nil {
		return err
	}

	candidates, err := detect.Scan(cwd)
	if err != nil {
		return err
	}

	defaultSelected := func() []string {
		var gitignored []string
		var fallback []string
		for _, c := range candidates {
			if c.Sensitive {
				continue
			}
			fallback = append(fallback, c.Path)
			if c.Kind == "dotenv" && c.GitIgnored {
				gitignored = append(gitignored, c.Path)
			}
		}
		if len(gitignored) > 0 {
			return gitignored
		}
		if len(fallback) > 0 {
			return fallback
		}
		return []string{".env"}
	}

	var selectedFiles []string
	if len(candidates) == 0 {
		fmt.Println("No configuration files detected; defaulting binding to .env.")
		selectedFiles = []string{".env"}
	} else {
		fmt.Println("Detected configuration candidates:")
		for i, c := range candidates {
			var parts []string
			if c.Sensitive {
				parts = append(parts, "SENSITIVE "+c.Kind)
			} else {
				parts = append(parts, c.Kind)
			}
			if c.GitIgnored {
				parts = append(parts, "gitignored")
			} else if !c.Sensitive && c.Kind == "config" {
				parts = append(parts, "tracked")
			}
			if c.Kind == "dotenv" {
				parts = append(parts, fmt.Sprintf("%d keys", c.KeyCount))
			}
			fmt.Printf("  [%d] %-28s (%s)\n", i+1, c.Path, strings.Join(parts, ", "))
		}

		if *yesFlag {
			selectedFiles = defaultSelected()
		} else {
			raw, err := prompt.Line("Select files to track (comma numbers, 'all', or Enter for default): ")
			if err != nil {
				return err
			}
			raw = strings.TrimSpace(raw)
			if raw == "" {
				selectedFiles = defaultSelected()
			} else if strings.EqualFold(raw, "all") {
				for _, c := range candidates {
					selectedFiles = append(selectedFiles, c.Path)
				}
			} else {
				for _, tok := range strings.Split(raw, ",") {
					tok = strings.TrimSpace(tok)
					var idx int
					if _, err := fmt.Sscanf(tok, "%d", &idx); err == nil && idx >= 1 && idx <= len(candidates) {
						selectedFiles = append(selectedFiles, candidates[idx-1].Path)
					}
				}
			}
			if len(selectedFiles) == 0 {
				selectedFiles = []string{".env"}
			}
		}
	}

	repoRef := strings.TrimSpace(*repoFlag)
	if repoRef == "" {
		defaultName := filepath.Base(cwd)
		ans, err := prompt.Line(fmt.Sprintf("Repository name [%s]: ", defaultName))
		if err != nil {
			return err
		}
		if ans == "" {
			repoRef = defaultName
		} else {
			repoRef = ans
		}
	}

	var targetRepo *api.Repo
	if existing, err := resolveRepo(client, repoRef); err == nil {
		targetRepo = existing
	} else {
		me, err := client.GetMe()
		if err != nil {
			return err
		}
		if !me.Vault.Setup || me.Vault.WrappedVaultKey == "" {
			return errors.New("vault is not set up yet; create your vault passphrase in the web app first")
		}
		pass, err := prompt.Passphrase("Vault passphrase (to wrap new repository key): ")
		if err != nil {
			return err
		}
		vaultDEK, err := crypto.UnlockVault(pass, me.Vault.WrappedVaultKey)
		if err != nil {
			return err
		}
		repoDEK, err := crypto.GenerateDEK()
		if err != nil {
			return err
		}
		wrappedRepoKey, err := crypto.WrapRepoKey(repoDEK, vaultDEK)
		if err != nil {
			return err
		}
		created, err := client.CreateRepo(repoRef, wrappedRepoKey, "")
		if err != nil {
			return err
		}
		targetRepo = created
		fmt.Printf("Created encrypted repository %s\n", targetRepo.Slug)
	}

	cfg := &config.WorkspaceConfig{
		Repository:  targetRepo.Slug,
		RepoID:      targetRepo.ID,
		Branch:      *branchFlag,
		Environment: *envFlag,
		Files:       selectedFiles,
		Server:      creds.Server,
	}
	if err := config.SaveWorkspace(cwd, cfg); err != nil {
		return err
	}

	fmt.Printf("Bound workspace to %s (%s / %s)\n", cfg.Repository, cfg.Branch, cfg.Environment)
	fmt.Printf("Tracked files: %s\n", strings.Join(cfg.Files, ", "))
	return nil
}

func Clone(args []string) error {
	fs := flag.NewFlagSet("clone", flag.ContinueOnError)
	branchFlag := fs.String("branch", "main", "Branch to bind")
	envFlag := fs.String("env", "development", "Environment to bind")
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
		return err
	}
	rest := fs.Args()
	if len(rest) < 1 {
		return errors.New("usage: renv clone <repository-slug-or-id> [--branch main] [--env development]")
	}

	cwd, err := os.Getwd()
	if err != nil {
		return err
	}
	client, creds, err := loadClient(*serverFlag)
	if err != nil {
		return err
	}
	repo, err := resolveRepo(client, rest[0])
	if err != nil {
		return err
	}

	cfg := &config.WorkspaceConfig{
		Repository:  repo.Slug,
		RepoID:      repo.ID,
		Branch:      *branchFlag,
		Environment: *envFlag,
		Files:       []string{".env"},
		Server:      creds.Server,
	}
	if err := config.SaveWorkspace(cwd, cfg); err != nil {
		return err
	}

	fmt.Printf("Bound workspace to %s (%s / %s). Run 'renv pull' or 'renv run' to load secrets.\n",
		cfg.Repository, cfg.Branch, cfg.Environment)
	return nil
}
