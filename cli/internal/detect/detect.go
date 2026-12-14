package detect

import (
	"bytes"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"

	"github.com/kingjethro999/renv/cli/internal/envfile"
)

type Candidate struct {
	Path       string
	Kind       string
	Sensitive  bool
	GitIgnored bool
	KeyCount   int
}

var skipDirs = map[string]bool{
	".git":         true,
	".renv":        true,
	".next":        true,
	".github":      true,
	".claude":      true,
	".agents":      true,
	".windsurf":    true,
	".trae":        true,
	".hermes":      true,
	".impeccable":  true,
	".aider-desk":  true,
	".autohand":    true,
	".21st":        true,
	".expo":        true,
	".temp":        true,
	".venv":        true,
	"__pycache__":  true,
	"android":      true,
	"ios":          true,
	"skills":       true,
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

func checkGitIgnored(root string, paths []string) map[string]bool {
	ignored := map[string]bool{}
	if len(paths) == 0 {
		return ignored
	}
	if _, err := os.Stat(filepath.Join(root, ".git")); err != nil {
		return ignored
	}
	cmd := exec.Command("git", "-C", root, "check-ignore", "--stdin")
	cmd.Stdin = strings.NewReader(strings.Join(paths, "\n") + "\n")
	var out bytes.Buffer
	cmd.Stdout = &out
	_ = cmd.Run()
	for _, line := range strings.Split(out.String(), "\n") {
		p := filepath.ToSlash(strings.TrimSpace(line))
		if p != "" {
			ignored[p] = true
		}
	}
	return ignored
}

func candidateRank(c Candidate) int {
	if c.Sensitive {
		return 3
	}
	if c.Kind == "dotenv" && c.GitIgnored {
		return 0
	}
	if c.Kind == "dotenv" {
		return 1
	}
	return 2
}

// Scan finds configuration file candidates in root without inspecting or
// uploading values. Example templates (.env.example) are excluded, while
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
			count := 0
			if raw, err := os.ReadFile(path); err == nil {
				count = len(envfile.Parse(string(raw)))
			}
			found = append(found, Candidate{Path: rel, Kind: "dotenv", KeyCount: count})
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

	var relPaths []string
	for _, c := range found {
		relPaths = append(relPaths, c.Path)
	}
	ignored := checkGitIgnored(root, relPaths)
	for i := range found {
		if ignored[found[i].Path] {
			found[i].GitIgnored = true
		}
	}

	sort.Slice(found, func(i, j int) bool {
		ri, rj := candidateRank(found[i]), candidateRank(found[j])
		if ri != rj {
			return ri < rj
		}
		return found[i].Path < found[j].Path
	})
	return found, nil
}
