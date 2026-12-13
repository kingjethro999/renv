package commands

import (
	"errors"
	"flag"
	"fmt"

	"github.com/kingjethro999/renv/cli/internal/config"
)

var validEnvs = map[string]bool{
	"development": true,
	"staging":     true,
	"production":  true,
}

func Env(args []string) error {
	sub := "list"
	rest := args
	if len(args) > 0 && args[0][0] != '-' {
		sub = args[0]
		rest = args[1:]
	}

	switch sub {
	case "list":
		fs := flag.NewFlagSet("env list", flag.ContinueOnError)
		serverFlag := fs.String("server", "", "Renv server base URL")
		if err := fs.Parse(rest); err != nil {
			return err
		}
		_, ws, _, err := loadWorkspaceAndClient(*serverFlag)
		if err != nil {
			return err
		}
		for _, e := range []string{"development", "staging", "production"} {
			mark := " "
			if e == ws.Environment {
				mark = "*"
			}
			fmt.Printf("%s %s\n", mark, e)
		}
		return nil

	case "switch":
		fs := flag.NewFlagSet("env switch", flag.ContinueOnError)
		serverFlag := fs.String("server", "", "Renv server base URL")
		if err := fs.Parse(rest); err != nil {
			return err
		}
		if len(fs.Args()) < 1 {
			return errors.New("usage: renv env switch <development|staging|production>")
		}
		next := fs.Args()[0]
		if !validEnvs[next] {
			return fmt.Errorf("invalid environment %q (use development, staging, or production)", next)
		}
		cwd, ws, _, err := loadWorkspaceAndClient(*serverFlag)
		if err != nil {
			return err
		}
		ws.Environment = next
		if err := config.SaveWorkspace(cwd, ws); err != nil {
			return err
		}
		fmt.Printf("Switched workspace environment to %s\n", ws.Environment)
		return nil

	default:
		return fmt.Errorf("unknown env subcommand %q (expected list or switch)", sub)
	}
}
