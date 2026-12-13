package commands

import (
	"errors"
	"flag"
	"fmt"

	"github.com/kingjethro999/renv/cli/internal/api"
	"github.com/kingjethro999/renv/cli/internal/config"
	"github.com/kingjethro999/renv/cli/internal/crypto"
)

func Branch(args []string) error {
	sub := "list"
	rest := args
	if len(args) > 0 && args[0][0] != '-' {
		sub = args[0]
		rest = args[1:]
	}

	switch sub {
	case "list":
		fs := flag.NewFlagSet("branch list", flag.ContinueOnError)
		serverFlag := fs.String("server", "", "Renv server base URL")
		if err := fs.Parse(rest); err != nil {
			return err
		}
		_, ws, client, err := loadWorkspaceAndClient(*serverFlag)
		if err != nil {
			return err
		}
		repoID, err := resolveWorkspaceRepoID(client, ws.RepoID, ws.Repository)
		if err != nil {
			return err
		}
		branches, err := client.ListBranches(repoID)
		if err != nil {
			return err
		}
		for _, b := range branches {
			mark := " "
			if b.Name == ws.Branch {
				mark = "*"
			}
			prot := "direct"
			if b.Protected == 1 {
				prot = "protected"
			}
			fmt.Printf("%s %-22s (%s)  dev:%d stg:%d prod:%d\n",
				mark, b.Name, prot, b.Counts.Development, b.Counts.Staging, b.Counts.Production)
		}
		return nil

	case "create":
		fs := flag.NewFlagSet("branch create", flag.ContinueOnError)
		fromFlag := fs.String("from", "main", "Base branch for snapshot")
		noCopy := fs.Bool("no-copy", false, "Create empty branch without copying snapshot")
		protectFlag := fs.Bool("protect", false, "Require pull requests on this branch")
		serverFlag := fs.String("server", "", "Renv server base URL")
		if err := fs.Parse(rest); err != nil {
			return err
		}
		if len(fs.Args()) < 1 {
			return errors.New("usage: renv branch create <name> [--from main] [--no-copy] [--protect]")
		}
		name := fs.Args()[0]

		_, ws, client, err := loadWorkspaceAndClient(*serverFlag)
		if err != nil {
			return err
		}
		repoID, err := resolveWorkspaceRepoID(client, ws.RepoID, ws.Repository)
		if err != nil {
			return err
		}

		var initial []api.InitialVariable
		if !*noCopy {
			repoDEK, err := unlockRepoDEK(client, repoID)
			if err != nil {
				return err
			}
			for _, env := range []string{"development", "staging", "production"} {
				vars, err := client.ListVariables(repoID, *fromFlag, env)
				if err != nil {
					continue
				}
				for _, v := range vars {
					plain, err := crypto.DecryptField(v.Ciphertext, repoDEK, crypto.FieldAAD(repoID, *fromFlag, env, v.Name))
					if err != nil {
						continue
					}
					reCipher, err := crypto.EncryptField(plain, repoDEK, crypto.FieldAAD(repoID, name, env, v.Name))
					if err != nil {
						continue
					}
					fp := v.FilePath
					if fp == "" {
						fp = ".env"
					}
					initial = append(initial, api.InitialVariable{
						Name:        v.Name,
						FilePath:    fp,
						Environment: env,
						Ciphertext:  reCipher,
					})
				}
			}
		}

		if err := client.CreateBranch(repoID, name, *fromFlag, *protectFlag, initial); err != nil {
			return err
		}
		fmt.Printf("Created branch %s from %s (%d variables copied)\n", name, *fromFlag, len(initial))
		return nil

	case "switch":
		fs := flag.NewFlagSet("branch switch", flag.ContinueOnError)
		serverFlag := fs.String("server", "", "Renv server base URL")
		if err := fs.Parse(rest); err != nil {
			return err
		}
		if len(fs.Args()) < 1 {
			return errors.New("usage: renv branch switch <name>")
		}
		cwd, ws, _, err := loadWorkspaceAndClient(*serverFlag)
		if err != nil {
			return err
		}
		ws.Branch = fs.Args()[0]
		if err := config.SaveWorkspace(cwd, ws); err != nil {
			return err
		}
		fmt.Printf("Switched workspace branch to %s\n", ws.Branch)
		return nil

	case "protect", "unprotect":
		fs := flag.NewFlagSet("branch protect", flag.ContinueOnError)
		serverFlag := fs.String("server", "", "Renv server base URL")
		if err := fs.Parse(rest); err != nil {
			return err
		}
		if len(fs.Args()) < 1 {
			return fmt.Errorf("usage: renv branch %s <name>", sub)
		}
		_, ws, client, err := loadWorkspaceAndClient(*serverFlag)
		if err != nil {
			return err
		}
		repoID, err := resolveWorkspaceRepoID(client, ws.RepoID, ws.Repository)
		if err != nil {
			return err
		}
		if err := client.SetBranchProtection(repoID, fs.Args()[0], sub == "protect"); err != nil {
			return err
		}
		fmt.Printf("Updated %s protection: %v\n", fs.Args()[0], sub == "protect")
		return nil

	case "delete":
		fs := flag.NewFlagSet("branch delete", flag.ContinueOnError)
		serverFlag := fs.String("server", "", "Renv server base URL")
		if err := fs.Parse(rest); err != nil {
			return err
		}
		if len(fs.Args()) < 1 {
			return errors.New("usage: renv branch delete <name>")
		}
		_, ws, client, err := loadWorkspaceAndClient(*serverFlag)
		if err != nil {
			return err
		}
		repoID, err := resolveWorkspaceRepoID(client, ws.RepoID, ws.Repository)
		if err != nil {
			return err
		}
		if err := client.DeleteBranch(repoID, fs.Args()[0]); err != nil {
			return err
		}
		fmt.Printf("Deleted branch %s\n", fs.Args()[0])
		return nil

	default:
		return fmt.Errorf("unknown branch subcommand %q (expected list, create, switch, protect, unprotect, delete)", sub)
	}
}
