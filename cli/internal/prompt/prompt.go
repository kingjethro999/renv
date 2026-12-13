package prompt

import (
	"bufio"
	"fmt"
	"os"
	"os/exec"
	"runtime"
	"strings"
)

// Passphrase reads from RENV_PASSPHRASE if set; otherwise reads from TTY
// with terminal echo disabled on Unix/macOS.
func Passphrase(label string) (string, error) {
	if env := os.Getenv("RENV_PASSPHRASE"); env != "" {
		return env, nil
	}

	fmt.Fprint(os.Stderr, label)
	if runtime.GOOS != "windows" {
		if tty, err := os.OpenFile("/dev/tty", os.O_RDWR, 0); err == nil {
			defer tty.Close()
			_ = sttyEcho(tty, false)
			defer func() {
				_ = sttyEcho(tty, true)
				fmt.Fprintln(os.Stderr)
			}()
			reader := bufio.NewReader(tty)
			line, err := reader.ReadString('\n')
			if err != nil && len(line) == 0 {
				return "", err
			}
			return strings.TrimRight(line, "\r\n"), nil
		}
	}

	reader := bufio.NewReader(os.Stdin)
	line, err := reader.ReadString('\n')
	if err != nil && len(line) == 0 {
		return "", err
	}
	return strings.TrimRight(line, "\r\n"), nil
}

func sttyEcho(tty *os.File, on bool) error {
	flag := "-echo"
	if on {
		flag = "echo"
	}
	cmd := exec.Command("stty", flag)
	cmd.Stdin = tty
	return cmd.Run()
}

func Line(label string) (string, error) {
	fmt.Fprint(os.Stderr, label)
	reader := bufio.NewReader(os.Stdin)
	line, err := reader.ReadString('\n')
	if err != nil && len(line) == 0 {
		return "", err
	}
	return strings.TrimSpace(line), nil
}

func Confirm(label string) (bool, error) {
	ans, err := Line(label + " [y/N]: ")
	if err != nil {
		return false, err
	}
	ans = strings.ToLower(strings.TrimSpace(ans))
	return ans == "y" || ans == "yes", nil
}
