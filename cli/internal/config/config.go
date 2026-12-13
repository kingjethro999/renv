package config

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
)

const DefaultServerURL = "https://renv.dev"

type WorkspaceConfig struct {
	Repository  string   `json:"repository"`
	RepoID      string   `json:"repoId,omitempty"`
	Branch      string   `json:"branch"`
	Environment string   `json:"environment"`
	Files       []string `json:"files"`
	Server      string   `json:"server,omitempty"`
	Note        string   `json:"note,omitempty"`
}

type Credentials struct {
	Server string `json:"server"`
	Token  string `json:"token"`
	Email  string `json:"email,omitempty"`
	UserID string `json:"userId,omitempty"`
}

func WorkspacePath(dir string) string {
	return filepath.Join(dir, ".renv", "config.json")
}

func LoadWorkspace(dir string) (*WorkspaceConfig, error) {
	path := WorkspacePath(dir)
	raw, err := os.ReadFile(path)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return nil, errors.New("no .renv/config.json found; run 'renv init' or 'renv clone <slug>'")
		}
		return nil, err
	}
	var cfg WorkspaceConfig
	if err := json.Unmarshal(raw, &cfg); err != nil {
		return nil, err
	}
	if cfg.Branch == "" {
		cfg.Branch = "main"
	}
	if cfg.Environment == "" {
		cfg.Environment = "development"
	}
	if len(cfg.Files) == 0 {
		cfg.Files = []string{".env"}
	}
	return &cfg, nil
}

func SaveWorkspace(dir string, cfg *WorkspaceConfig) error {
	renvDir := filepath.Join(dir, ".renv")
	if err := os.MkdirAll(renvDir, 0o755); err != nil {
		return err
	}
	if cfg.Note == "" {
		cfg.Note = "Workspace binding for renv. No secret values are stored in this folder."
	}
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}
	data = append(data, '\n')
	return os.WriteFile(WorkspacePath(dir), data, 0o644)
}

func CredentialsPath() (string, error) {
	if custom := os.Getenv("RENV_CREDENTIALS_PATH"); custom != "" {
		return custom, nil
	}
	base, err := os.UserConfigDir()
	if err != nil || base == "" {
		home, herr := os.UserHomeDir()
		if herr != nil {
			return "", herr
		}
		base = filepath.Join(home, ".config")
	}
	return filepath.Join(base, "renv", "credentials.json"), nil
}

func LoadCredentials() (*Credentials, error) {
	if tok := os.Getenv("RENV_TOKEN"); tok != "" {
		srv := os.Getenv("RENV_SERVER")
		if srv == "" {
			srv = "http://localhost:3000"
		}
		return &Credentials{Server: srv, Token: tok}, nil
	}
	p, err := CredentialsPath()
	if err != nil {
		return nil, err
	}
	raw, err := os.ReadFile(p)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return nil, errors.New("not signed in; run 'renv login' first")
		}
		return nil, err
	}
	var creds Credentials
	if err := json.Unmarshal(raw, &creds); err != nil {
		return nil, err
	}
	if creds.Token == "" {
		return nil, errors.New("not signed in; run 'renv login' first")
	}
	if creds.Server == "" {
		creds.Server = DefaultServerURL
	}
	return &creds, nil
}

func SaveCredentials(creds *Credentials) error {
	p, err := CredentialsPath()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
		return err
	}
	data, err := json.MarshalIndent(creds, "", "  ")
	if err != nil {
		return err
	}
	data = append(data, '\n')
	return os.WriteFile(p, data, 0o600)
}

func ClearCredentials() error {
	p, err := CredentialsPath()
	if err != nil {
		return err
	}
	if err := os.Remove(p); err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	return nil
}

func ResolveServer(override string, ws *WorkspaceConfig, creds *Credentials) string {
	if override != "" {
		return override
	}
	if envSrv := os.Getenv("RENV_SERVER"); envSrv != "" {
		return envSrv
	}
	if ws != nil && ws.Server != "" {
		return ws.Server
	}
	if creds != nil && creds.Server != "" {
		return creds.Server
	}
	return "http://localhost:3000"
}
