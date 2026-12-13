package main

import (
	"errors"
	"fmt"
	"os"

	"github.com/kingjethro999/renv/cli/internal/commands"
)

var Version = "dev"

const usageText = `renv - private, Git-style environment variables

Usage:
  renv <command> [flags]

Commands:
  login       Authenticate this device
  logout      Remove local device credentials
  whoami      Show active account, vault status, and workspace binding
  init        Detect configuration files and bind a repository
  clone       Bind workspace to an existing repository
  pull        Fetch and decrypt authorized configuration locally
  diff        Compare local files with remote head (names only)
  push        Encrypt and push changes (or open a pull request)
  log         View commit history
  rollback    Restore an earlier revision as a new commit
  branch      Manage configuration branches (list, create, switch, protect, delete)
  env         Manage target environment (list, switch)
  run         Inject decrypted variables into a child process without disk writes

Flags:
  --version   Print version and exit
  --help      Show help
`

func main() {
	if err := execute(os.Args[1:]); err != nil {
		var exitErr *commands.ExitError
		if errors.As(err, &exitErr) {
			os.Exit(exitErr.Code)
		}
		fmt.Fprintf(os.Stderr, "renv: %v\n", err)
		os.Exit(1)
	}
}

func execute(args []string) error {
	if len(args) == 0 {
		fmt.Print(usageText)
		return nil
	}

	switch args[0] {
	case "--version", "-v", "version":
		fmt.Printf("renv %s\n", Version)
		return nil
	case "--help", "-h", "help":
		fmt.Print(usageText)
		return nil
	case "login":
		return commands.Login(args[1:])
	case "logout":
		return commands.Logout(args[1:])
	case "whoami":
		return commands.Whoami(args[1:])
	case "init":
		return commands.Init(args[1:])
	case "clone":
		return commands.Clone(args[1:])
	case "pull":
		return commands.Pull(args[1:])
	case "diff":
		return commands.Diff(args[1:])
	case "push":
		return commands.Push(args[1:])
	case "log":
		return commands.Log(args[1:])
	case "rollback":
		return commands.Rollback(args[1:])
	case "branch":
		return commands.Branch(args[1:])
	case "env":
		return commands.Env(args[1:])
	case "run":
		return commands.Run(args[1:])
	default:
		return fmt.Errorf("unknown command %q; run 'renv help' for usage", args[0])
	}
}
