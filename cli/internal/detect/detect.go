package detect

import (
	"io/fs"
	"path/filepath"
	"sort"
	"strings"
)

type Candidate struct {
	Path      string
	Kind      string
	Sensitive bool
}

var skipDirs = map[string]bool{
	".git":         true,
	".renv":        true,
	".next":        true,
	"node_modules": true,
	"dist":         true,
	"build":        true,
	"out":          true,
	"vendor":       true,
	"data":         true,
}

var ignoreConfigs = map[string]bool{
	"package.json":      true,
	"package-lock.json": true,
	"tsconfig.json":     true,
	"jsconfig.json":     true,
	"eslint.config.mjs": true,
}

// Scan finds configuration file candidates in root without inspecting or
// uploading contents. Example templates (.env.example) are excluded, while
// certificates and private keys are flagged Sensitive=true.
func Scan(root string) ([]Candidate, error) {
	var found []Candidate

	err := filepath.WalkDir(root, func(path string, d fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return nil
		}
		name := d.Name()
		if d.IsDir() {
			if path != root && skipDirs[name] {
				return filepath.SkipDir
			}
			return nil
		}

		rel, err := filepath.Rel(root, path)
		if err != nil {
			return nil
		}
		rel = filepath.ToSlash(rel)
		if strings.Count(rel, "/") > 2 {
			return nil
		}
		lower := strings.ToLower(name)

		if lower == ".env.example" || strings.HasSuffix(lower, ".example") {
			return nil
		}
		if ignoreConfigs[lower] {
			return nil
		}

		switch {
		case lower == ".env" || strings.HasPrefix(lower, ".env."):
			found = append(found, Candidate{Path: rel, Kind: "dotenv"})
		case lower == "docker-compose.yml" || lower == "docker-compose.yaml" || lower == "compose.yml" || lower == "compose.yaml":
			found = append(found, Candidate{Path: rel, Kind: "docker"})
		case strings.HasSuffix(lower, ".pem") || strings.HasSuffix(lower, ".key"):
			found = append(found, Candidate{Path: rel, Kind: "certificate/key", Sensitive: true})
		case strings.HasSuffix(lower, ".yaml") || strings.HasSuffix(lower, ".yml") || strings.HasSuffix(lower, ".toml") || strings.HasSuffix(lower, ".ini"):
			found = append(found, Candidate{Path: rel, Kind: "config"})
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	sort.Slice(found, func(i, j int) bool {
		if found[i].Sensitive != found[j].Sensitive {
			return !found[i].Sensitive
		}
		return found[i].Path < found[j].Path
	})
	return found, nil
}
