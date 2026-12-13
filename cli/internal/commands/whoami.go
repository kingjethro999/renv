package commands

import (
	"flag"
	"fmt"
	"os"

	"github.com/kingjethro999/renv/cli/internal/config"
)

func Whoami(args []string) error {
	fs := flag.NewFlagSet("whoami", flag.ContinueOnError)
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
		return err
	}

	client, creds, err := loadClient(*serverFlag)
	if err != nil {
		return err
	}
	me, err := client.GetMe()
	if err != nil {
		return err
	}
	repos, _ := client.ListRepos()

	fmt.Printf("User:         %s\n", me.User.Email)
	fmt.Printf("Server:       %s\n", creds.Server)
	if me.Vault.Setup {
		fmt.Println("Vault:        configured (unlocks locally with passphrase)")
	} else {
		fmt.Println("Vault:        not configured")
	}
	if me.Vault.Identity.PublicKey != "" {
		fmt.Println("Identity key: ECDH P-256 active")
	} else {
		fmt.Println("Identity key: not initialized")
	}
	fmt.Printf("Repositories: %d accessible\n", len(repos))

	if cwd, err := os.Getwd(); err == nil {
		if ws, err := config.LoadWorkspace(cwd); err == nil {
			fmt.Printf("Workspace:    %s (%s / %s)\n", ws.Repository, ws.Branch, ws.Environment)
		}
	}
	return nil
}
