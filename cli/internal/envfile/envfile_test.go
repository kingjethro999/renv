package envfile

import "testing"

func TestParseAndFormat(t *testing.T) {
	raw := `
# comment line
export DATABASE_URL="postgres://user:pass@localhost:5432/app"
PORT=3000
GREETING='hello world'
`
	entries := Parse(raw)
	if len(entries) != 3 {
		t.Fatalf("expected 3 entries, got %d", len(entries))
	}
	if entries[0].Name != "DATABASE_URL" || entries[0].Value != "postgres://user:pass@localhost:5432/app" {
		t.Fatalf("unexpected entry 0: %+v", entries[0])
	}
	if entries[2].Name != "GREETING" || entries[2].Value != "hello world" {
		t.Fatalf("unexpected entry 2: %+v", entries[2])
	}

	formatted := Format(entries)
	reparsed := Parse(formatted)
	if len(reparsed) != 3 {
		t.Fatalf("roundtrip length mismatch: %d", len(reparsed))
	}
}
