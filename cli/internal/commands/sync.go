package commands

import (
	"errors"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"sort"

	"github.com/kingjethro999/renv/cli/internal/api"
	"github.com/kingjethro999/renv/cli/internal/crypto"
	"github.com/kingjethro999/renv/cli/internal/envfile"
	"github.com/kingjethro999/renv/cli/internal/prompt"
)

func resolveWorkspaceRepoID(client *api.Client, repoID, repoSlug string) (string, error) {
	if repoID != "" {
		return repoID, nil
	}
	r, err := resolveRepo(client, repoSlug)
	if err != nil {
		return "", err
	}
	return r.ID, nil
}

func Pull(args []string) error {
	fs := flag.NewFlagSet("pull", flag.ContinueOnError)
	branchFlag := fs.String("branch", "", "Override branch")
	envFlag := fs.String("env", "", "Override environment")
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
		return err
	}

	cwd, ws, client, err := loadWorkspaceAndClient(*serverFlag)
	if err != nil {
		return err
	}
	branch := ws.Branch
	if *branchFlag != "" {
		branch = *branchFlag
	}
	env := ws.Environment
	if *envFlag != "" {
		env = *envFlag
	}

	repoID, err := resolveWorkspaceRepoID(client, ws.RepoID, ws.Repository)
	if err != nil {
		return err
	}
	repoDEK, err := unlockRepoDEK(client, repoID)
	if err != nil {
		return err
	}

	vars, err := client.ListVariables(repoID, branch, env)
	if err != nil {
		return err
	}

	byFile := map[string][]envfile.Entry{}
	for _, v := range vars {
		fp := v.FilePath
		if fp == "" {
			fp = ".env"
		}
		plain, err := crypto.DecryptField(v.Ciphertext, repoDEK, crypto.FieldAAD(repoID, branch, env, v.Name))
		if err != nil {
			return fmt.Errorf("failed decrypting %s: %w", v.Name, err)
		}
		byFile[fp] = append(byFile[fp], envfile.Entry{Name: v.Name, Value: plain})
	}

	if len(byFile) == 0 {
		fmt.Printf("%s / %s / %s: 0 variables on remote\n", ws.Repository, branch, env)
		return nil
	}

	total := 0
	for fp, entries := range byFile {
		target := filepath.Join(cwd, filepath.FromSlash(fp))
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return err
		}
		if err := os.WriteFile(target, []byte(envfile.Format(entries)), 0o600); err != nil {
			return err
		}
		total += len(entries)
		fmt.Printf("Wrote %s (%d variables, mode 0600)\n", fp, len(entries))
	}
	fmt.Printf("%s · %s · %s: %d variables decrypted on this device\n", ws.Repository, branch, env, total)
	return nil
}

func varKey(filePath, name string) string {
	if filePath == "" {
		filePath = ".env"
	}
	return filePath + "\x00" + name
}

type localEntry struct {
	Name     string
	Value    string
	FilePath string
}

func readLocalTracked(cwd string, files []string) (map[string]localEntry, error) {
	out := map[string]localEntry{}
	for _, fp := range files {
		full := filepath.Join(cwd, filepath.FromSlash(fp))
		raw, err := os.ReadFile(full)
		if err != nil {
			if errors.Is(err, os.ErrNotExist) {
				continue
			}
			return nil, err
		}
		for _, e := range envfile.Parse(string(raw)) {
			out[varKey(fp, e.Name)] = localEntry{Name: e.Name, Value: e.Value, FilePath: fp}
		}
	}
	return out, nil
}

func Diff(args []string) error {
	fs := flag.NewFlagSet("diff", flag.ContinueOnError)
	branchFlag := fs.String("branch", "", "Override branch")
	envFlag := fs.String("env", "", "Override environment")
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
		return err
	}

	cwd, ws, client, err := loadWorkspaceAndClient(*serverFlag)
	if err != nil {
		return err
	}
	branch := ws.Branch
	if *branchFlag != "" {
		branch = *branchFlag
	}
	env := ws.Environment
	if *envFlag != "" {
		env = *envFlag
	}

	repoID, err := resolveWorkspaceRepoID(client, ws.RepoID, ws.Repository)
	if err != nil {
		return err
	}
	repoDEK, err := unlockRepoDEK(client, repoID)
	if err != nil {
		return err
	}

	local, err := readLocalTracked(cwd, ws.Files)
	if err != nil {
		return err
	}
	remoteRows, err := client.ListVariables(repoID, branch, env)
	if err != nil {
		return err
	}

	remote := map[string]localEntry{}
	for _, r := range remoteRows {
		plain, err := crypto.DecryptField(r.Ciphertext, repoDEK, crypto.FieldAAD(repoID, branch, env, r.Name))
		if err != nil {
			fmt.Printf("? %-28s (%s) undecryptable (%v)\n", r.Name, r.FilePath, err)
			continue
		}
		fp := r.FilePath
		if fp == "" {
			fp = ".env"
		}
		remote[varKey(fp, r.Name)] = localEntry{Name: r.Name, Value: plain, FilePath: fp}
	}

	var localKeys []string
	for k := range local {
		localKeys = append(localKeys, k)
	}
	sort.Slice(localKeys, func(i, j int) bool {
		li, lj := local[localKeys[i]], local[localKeys[j]]
		if li.FilePath != lj.FilePath {
			return li.FilePath < lj.FilePath
		}
		return li.Name < lj.Name
	})

	changes := 0
	for _, k := range localKeys {
		le := local[k]
		re, exists := remote[k]
		if !exists {
			fmt.Printf("+ %-28s (%s, local only)\n", le.Name, le.FilePath)
			changes++
		} else if re.Value != le.Value {
			fmt.Printf("~ %-28s (%s, modified locally; values hidden)\n", le.Name, le.FilePath)
			changes++
		}
	}

	var remoteOnly []localEntry
	for k, re := range remote {
		if _, exists := local[k]; !exists {
			remoteOnly = append(remoteOnly, re)
		}
	}
	sort.Slice(remoteOnly, func(i, j int) bool {
		if remoteOnly[i].FilePath != remoteOnly[j].FilePath {
			return remoteOnly[i].FilePath < remoteOnly[j].FilePath
		}
		return remoteOnly[i].Name < remoteOnly[j].Name
	})
	for _, re := range remoteOnly {
		fmt.Printf("- %-28s (%s, remote only, missing locally)\n", re.Name, re.FilePath)
		changes++
	}

	if changes == 0 {
		fmt.Printf("%s (%s / %s): local and remote match\n", ws.Repository, branch, env)
	}
	return nil
}

func Push(args []string) error {
	fs := flag.NewFlagSet("push", flag.ContinueOnError)
	msgFlag := fs.String("m", "", "Commit message")
	prFlag := fs.Bool("pr", false, "Open a pull request instead of direct push")
	titleFlag := fs.String("title", "", "Pull request title")
	branchFlag := fs.String("branch", "", "Target branch")
	envFlag := fs.String("env", "", "Target environment")
	yesFlag := fs.Bool("yes", false, "Skip confirmation prompt")
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
		return err
	}

	cwd, ws, client, err := loadWorkspaceAndClient(*serverFlag)
	if err != nil {
		return err
	}
	branch := ws.Branch
	if *branchFlag != "" {
		branch = *branchFlag
	}
	env := ws.Environment
	if *envFlag != "" {
		env = *envFlag
	}

	repoID, err := resolveWorkspaceRepoID(client, ws.RepoID, ws.Repository)
	if err != nil {
		return err
	}
	repoDEK, err := unlockRepoDEK(client, repoID)
	if err != nil {
		return err
	}

	local, err := readLocalTracked(cwd, ws.Files)
	if err != nil {
		return err
	}
	if len(local) == 0 {
		return fmt.Errorf("no variables found in tracked files (%v)", ws.Files)
	}

	remoteRows, err := client.ListVariables(repoID, branch, env)
	if err != nil {
		return err
	}
	remote := map[string]string{}
	for _, r := range remoteRows {
		plain, err := crypto.DecryptField(r.Ciphertext, repoDEK, crypto.FieldAAD(repoID, branch, env, r.Name))
		if err == nil {
			remote[varKey(r.FilePath, r.Name)] = plain
		}
	}

	type pendingChange struct {
		action   string
		name     string
		filePath string
		value    string
	}
	var pending []pendingChange
	for k, le := range local {
		rv, exists := remote[k]
		if !exists {
			pending = append(pending, pendingChange{action: "add", name: le.Name, filePath: le.FilePath, value: le.Value})
		} else if rv != le.Value {
			pending = append(pending, pendingChange{action: "update", name: le.Name, filePath: le.FilePath, value: le.Value})
		}
	}
	sort.Slice(pending, func(i, j int) bool {
		if pending[i].filePath != pending[j].filePath {
			return pending[i].filePath < pending[j].filePath
		}
		return pending[i].name < pending[j].name
	})

	if len(pending) == 0 {
		fmt.Println("Everything up to date.")
		return nil
	}

	fmt.Printf("Changes to encrypt and upload (%s / %s):\n", branch, env)
	for _, p := range pending {
		sym := "+"
		if p.action == "update" {
			sym = "~"
		}
		fmt.Printf("  %s %s (%s)\n", sym, p.name, p.filePath)
	}

	if !*yesFlag {
		ok, err := prompt.Confirm("Encrypt and upload these changes?")
		if err != nil {
			return err
		}
		if !ok {
			fmt.Println("Aborted.")
			return nil
		}
	}

	openPR := *prFlag
	if !openPR {
		for _, p := range pending {
			ct, err := crypto.EncryptField(p.value, repoDEK, crypto.FieldAAD(repoID, branch, env, p.name))
			if err != nil {
				return err
			}
			err = client.UpsertVariable(repoID, branch, env, p.filePath, p.name, ct, *msgFlag)
			if err != nil {
				var apiErr *api.APIError
				if errors.As(err, &apiErr) && apiErr.Status == 409 {
					fmt.Printf("Branch %q is protected; opening a pull request instead.\n", branch)
					openPR = true
					break
				}
				return err
			}
		}
	}

	if openPR {
		var prChanges []api.PullRequestChange
		for _, p := range pending {
			ct, err := crypto.EncryptField(p.value, repoDEK, crypto.FieldAAD(repoID, branch, env, p.name))
			if err != nil {
				return err
			}
			prChanges = append(prChanges, api.PullRequestChange{
				Action:     p.action,
				Name:       p.name,
				FilePath:   p.filePath,
				Ciphertext: &ct,
			})
		}
		title := *titleFlag
		if title == "" {
			if *msgFlag != "" {
				title = *msgFlag
			} else {
				title = fmt.Sprintf("Update %d variables in %s/%s", len(prChanges), branch, env)
			}
		}
		pr, err := client.CreatePullRequest(repoID, title, "", ws.Branch, branch, env, prChanges)
		if err != nil {
			return err
		}
		fmt.Printf("Opened pull request #%d: %s\n", pr.Number, pr.Title)
		return nil
	}

	fmt.Printf("Encrypted and pushed %d change(s) to %s (%s / %s).\n", len(pending), ws.Repository, branch, env)
	return nil
}
