package envfile

import (
	"fmt"
	"regexp"
	"sort"
	"strings"
)

var validName = regexp.MustCompile(`^[A-Za-z_][A-Za-z0-9_.]*$`)

type Entry struct {
	Name  string
	Value string
}

func Parse(raw string) []Entry {
	var out []Entry
	seen := map[string]int{}
	for _, line := range strings.Split(strings.ReplaceAll(raw, "\r\n", "\n"), "\n") {
		trimmed := strings.TrimSpace(line)
		if trimmed == "" || strings.HasPrefix(trimmed, "#") {
			continue
		}
		trimmed = strings.TrimPrefix(trimmed, "export ")
		eq := strings.IndexByte(trimmed, '=')
		if eq <= 0 {
			continue
		}
		name := strings.TrimSpace(trimmed[:eq])
		if !validName.MatchString(name) {
			continue
		}
		val := strings.TrimSpace(trimmed[eq+1:])
		if len(val) >= 2 && ((val[0] == '"' && val[len(val)-1] == '"') || (val[0] == '\'' && val[len(val)-1] == '\'')) {
			val = val[1 : len(val)-1]
		}
		if idx, exists := seen[name]; exists {
			out[idx].Value = val
		} else {
			seen[name] = len(out)
			out = append(out, Entry{Name: name, Value: val})
		}
	}
	return out
}

func Format(entries []Entry) string {
	sorted := make([]Entry, len(entries))
	copy(sorted, entries)
	sort.Slice(sorted, func(i, j int) bool {
		return sorted[i].Name < sorted[j].Name
	})

	var b strings.Builder
	for _, e := range sorted {
		if strings.ContainsAny(e.Value, " \t#\n\"'") {
			escaped := strings.ReplaceAll(e.Value, `"`, `\"`)
			fmt.Fprintf(&b, "%s=\"%s\"\n", e.Name, escaped)
		} else {
			fmt.Fprintf(&b, "%s=%s\n", e.Name, e.Value)
		}
	}
	return b.String()
}
