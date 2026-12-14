package detect

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

func TestScanCandidates(t *testing.T) {
	dir := t.TempDir()
	files := []string{
		".env",
		".env.local",
		"admin/.env",
		"mobile/.env",
		"supabase/.env",
		".env.example",
		"admin/.env.example",
		"package.json",
		"docker-compose.yml",
		"config/database.yaml",
		"certs/server.pem",
		"node_modules/pkg/.env",
		".claude/skills/.env",
		"mobile/android/.env",
	}
	for _, f := range files {
		full := filepath.Join(dir, f)
		if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
			t.Fatal(err)
		}
		content := "A=1\nB=2\n"
		if err := os.WriteFile(full, []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
	}

	if _, err := exec.LookPath("git"); err == nil {
		if err := exec.Command("git", "-C", dir, "init").Run(); err == nil {
			_ = os.WriteFile(filepath.Join(dir, ".gitignore"), []byte(".env\n.env.*\n*/.env\n"), 0o644)
		}
	}

	got, err := Scan(dir)
	if err != nil {
		t.Fatalf("Scan: %v", err)
	}

	paths := map[string]Candidate{}
	for _, c := range got {
		paths[c.Path] = c
	}

	for _, want := range []string{".env", ".env.local", "admin/.env", "mobile/.env", "supabase/.env", "docker-compose.yml", "config/database.yaml", "certs/server.pem"} {
		if _, ok := paths[want]; !ok {
			t.Fatalf("missing expected candidate %s (got %+v)", want, got)
		}
	}
	if paths["admin/.env"].KeyCount != 2 {
		t.Fatalf("expected admin/.env KeyCount=2, got %d", paths["admin/.env"].KeyCount)
	}
	if !paths["certs/server.pem"].Sensitive {
		t.Fatal("expected certs/server.pem to be marked Sensitive")
	}
	if !got[len(got)-1].Sensitive {
		t.Fatalf("expected Sensitive candidate last, got %+v", got[len(got)-1])
	}
	for _, skip := range []string{".env.example", "admin/.env.example", "package.json", "node_modules/pkg/.env", ".claude/skills/.env", "mobile/android/.env"} {
		if _, ok := paths[skip]; ok {
			t.Fatalf("should have skipped %s", skip)
		}
	}
}
