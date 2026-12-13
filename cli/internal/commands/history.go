package commands

import (
	"errors"
	"flag"
	"fmt"
	"strings"
)

func Log(args []string) error {
	fs := flag.NewFlagSet("log", flag.ContinueOnError)
	branchFlag := fs.String("branch", "", "Filter by branch")
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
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

	commits, err := client.ListCommits(repoID, *branchFlag)
	if err != nil {
		return err
	}
	if len(commits) == 0 {
		fmt.Println("No commits recorded yet.")
		return nil
	}

	for _, c := range commits {
		author := c.AuthorEmail
		if author == "" {
			author = "member"
		}
		fmt.Printf("%s  %-16s  %-22s  %s\n",
			c.ShortSHA, c.Branch+"/"+c.Environment, author, c.Message)
	}
	return nil
}

func Rollback(args []string) error {
	fs := flag.NewFlagSet("rollback", flag.ContinueOnError)
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
		return err
	}
	rest := fs.Args()
	if len(rest) < 1 {
		return errors.New("usage: renv rollback <commit-sha-or-id>")
	}
	target := strings.TrimSpace(rest[0])

	_, ws, client, err := loadWorkspaceAndClient(*serverFlag)
	if err != nil {
		return err
	}
	repoID, err := resolveWorkspaceRepoID(client, ws.RepoID, ws.Repository)
	if err != nil {
		return err
	}

	commits, err := client.ListCommits(repoID, "")
	if err != nil {
		return err
	}
	var matchID string
	for _, c := range commits {
		if c.ID == target || strings.HasPrefix(c.ShortSHA, target) {
			matchID = c.ID
			break
		}
	}
	if matchID == "" {
		return fmt.Errorf("commit %q not found", target)
	}

	newCommit, err := client.RollbackCommit(repoID, matchID)
	if err != nil {
		return err
	}
	fmt.Printf("Published rollback commit %s (%s)\n", newCommit.ShortSHA, newCommit.Message)
	return nil
}
