package commands

import (
	"errors"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"os/signal"
	"syscall"

	"github.com/kingjethro999/renv/cli/internal/crypto"
)

type ExitError struct {
	Code int
}

func (e *ExitError) Error() string {
	return fmt.Sprintf("command exited with code %d", e.Code)
}

// Run decrypts variables in memory and injects them directly into the child
// process environment without writing any plaintext file to disk.
func Run(args []string) error {
	fs := flag.NewFlagSet("run", flag.ContinueOnError)
	branchFlag := fs.String("branch", "", "Override branch")
	envFlag := fs.String("env", "", "Override environment")
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
		return err
	}
	cmdArgs := fs.Args()
	if len(cmdArgs) > 0 && cmdArgs[0] == "--" {
		cmdArgs = cmdArgs[1:]
	}
	if len(cmdArgs) == 0 {
		return errors.New("usage: renv run [--branch main] [--env development] -- <command...>")
	}

	_, ws, client, err := loadWorkspaceAndClient(*serverFlag)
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

	rows, err := client.ListVariables(repoID, branch, env)
	if err != nil {
		return err
	}

	childEnv := os.Environ()
	for _, r := range rows {
		plain, err := crypto.DecryptField(r.Ciphertext, repoDEK, crypto.FieldAAD(repoID, branch, env, r.Name))
		if err != nil {
			return fmt.Errorf("failed decrypting %s: %w", r.Name, err)
		}
		childEnv = append(childEnv, r.Name+"="+plain)
	}

	cmd := exec.Command(cmdArgs[0], cmdArgs[1:]...)
	cmd.Env = childEnv
	cmd.Stdin = os.Stdin
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr

	if err := cmd.Start(); err != nil {
		return err
	}

	sigCh := make(chan os.Signal, 2)
	signal.Notify(sigCh, os.Interrupt, syscall.SIGTERM)
	go func() {
		for sig := range sigCh {
			if cmd.Process != nil {
				_ = cmd.Process.Signal(sig)
			}
		}
	}()

	waitErr := cmd.Wait()
	signal.Stop(sigCh)
	close(sigCh)

	if waitErr != nil {
		var exitErr *exec.ExitError
		if errors.As(waitErr, &exitErr) {
			return &ExitError{Code: exitErr.ExitCode()}
		}
		return waitErr
	}
	return nil
}
