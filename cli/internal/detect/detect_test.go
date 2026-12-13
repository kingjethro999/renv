package detect

import (
	"os"
	"path/filepath"
	"testing"
)

func TestScanCandidates(t *testing.T) {
	dir := t.TempDir()
	files := []string{
		".env",
		".env.local",
		".env.example",
		"package.json",
		"docker-compose.yml",
		"config/database.yaml",
		"certs/server.pem",
		"node_modules/pkg/.env",
	}
	for _, f := range files {
		full := filepath.Join(dir, f)
		if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(full, []byte("x=1\n"), 0o600); err != nil {
			t.Fatal(err)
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

	for _, want := range []string{".env", ".env.local", "docker-compose.yml", "config/database.yaml", "certs/server.pem"} {
		if _, ok := paths[want]; !ok {
			t.Fatalf("missing expected candidate %s (got %+v)", want, got)
		}
	}
	if !paths["certs/server.pem"].Sensitive {
		t.Fatal("expected certs/server.pem to be marked Sensitive")
	}
	for _, skip := range []string{".env.example", "package.json", "node_modules/pkg/.env"} {
		if _, ok := paths[skip]; ok {
			t.Fatalf("should have skipped %s", skip)
		}
	}
}
