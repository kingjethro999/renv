package commands

import (
	"flag"
	"fmt"
	"os"
	"os/exec"
	"runtime"
	"strings"
	"time"

	"github.com/kingjethro999/renv/cli/internal/api"
	"github.com/kingjethro999/renv/cli/internal/config"
)

func openBrowser(url string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "darwin":
		cmd = exec.Command("open", url)
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	default:
		cmd = exec.Command("xdg-open", url)
	}
	_ = cmd.Start()
}

func Login(args []string) error {
	fs := flag.NewFlagSet("login", flag.ContinueOnError)
	serverFlag := fs.String("server", "", "Renv server base URL")
	tokenFlag := fs.String("token", "", "Enroll directly with an API session token")
	noBrowser := fs.Bool("no-browser", false, "Do not open browser automatically")
	if err := fs.Parse(args); err != nil {
		return err
	}

	srv := config.ResolveServer(*serverFlag, nil, nil)

	if *tokenFlag != "" {
		client := api.NewClient(srv, *tokenFlag)
		me, err := client.GetMe()
		if err != nil {
			return fmt.Errorf("token check failed: %w", err)
		}
		if err := config.SaveCredentials(&config.Credentials{
			Server: srv,
			Token:  *tokenFlag,
			Email:  me.User.Email,
			UserID: me.User.ID,
		}); err != nil {
			return err
		}
		fmt.Printf("Signed in as %s (%s)\n", me.User.Email, srv)
		return nil
	}

	hostname, _ := os.Hostname()
	if hostname == "" {
		hostname = "renv-cli"
	}

	client := api.NewClient(srv, "")
	start, err := client.StartDeviceAuth(hostname)
	if err != nil {
		return fmt.Errorf("could not start device login against %s: %w", srv, err)
	}

	fullURL := strings.TrimRight(srv, "/") + start.VerificationURL
	fmt.Printf("Verification code: %s\n", start.UserCode)
	fmt.Printf("Open in your browser to approve: %s\n", fullURL)
	if !*noBrowser {
		openBrowser(fullURL)
	}
	fmt.Println("Waiting for approval...")

	interval := time.Duration(start.Interval) * time.Second
	if interval < time.Second {
		interval = 2 * time.Second
	}
	deadline := time.Now().Add(time.Duration(start.ExpiresIn) * time.Second)

	for time.Now().Before(deadline) {
		time.Sleep(interval)
		poll, err := client.PollDeviceAuth(start.DeviceCode)
		if err != nil {
			return err
		}
		if poll.Status == "approved" && poll.Token != "" {
			if err := config.SaveCredentials(&config.Credentials{
				Server: srv,
				Token:  poll.Token,
				Email:  poll.User.Email,
				UserID: poll.User.ID,
			}); err != nil {
				return err
			}
			fmt.Printf("Signed in as %s\n", poll.User.Email)
			return nil
		}
	}

	return fmt.Errorf("device login timed out after %ds", start.ExpiresIn)
}

func Logout(args []string) error {
	fs := flag.NewFlagSet("logout", flag.ContinueOnError)
	serverFlag := fs.String("server", "", "Renv server base URL")
	if err := fs.Parse(args); err != nil {
		return err
	}

	if client, _, err := loadClient(*serverFlag); err == nil {
		_ = client.Logout()
	}
	if err := config.ClearCredentials(); err != nil {
		return err
	}
	fmt.Println("Removed local device credentials.")
	return nil
}
