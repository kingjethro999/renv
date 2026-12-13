package api

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type APIError struct {
	Status  int
	Message string
}

func (e *APIError) Error() string {
	if e.Message != "" {
		return fmt.Sprintf("HTTP %d: %s", e.Status, e.Message)
	}
	return fmt.Sprintf("HTTP %d", e.Status)
}

type Client struct {
	BaseURL string
	Token   string
	HTTP    *http.Client
}

func NewClient(baseURL, token string) *Client {
	return &Client{
		BaseURL: strings.TrimRight(baseURL, "/"),
		Token:   token,
		HTTP:    &http.Client{Timeout: 30 * time.Second},
	}
}

func (c *Client) do(method, path string, reqBody any, out any) error {
	var bodyReader io.Reader
	if reqBody != nil {
		raw, err := json.Marshal(reqBody)
		if err != nil {
			return err
		}
		bodyReader = bytes.NewReader(raw)
	}

	req, err := http.NewRequest(method, c.BaseURL+path, bodyReader)
	if err != nil {
		return err
	}
	if reqBody != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if c.Token != "" {
		req.Header.Set("Authorization", "Bearer "+c.Token)
	}

	resp, err := c.HTTP.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return err
	}

	if resp.StatusCode >= 400 {
		var errPayload struct {
			Error string `json:"error"`
		}
		_ = json.Unmarshal(respBytes, &errPayload)
		return &APIError{Status: resp.StatusCode, Message: errPayload.Error}
	}

	if out != nil && len(respBytes) > 0 {
		if err := json.Unmarshal(respBytes, out); err != nil {
			return err
		}
	}
	return nil
}

/* ---------- Device Auth ---------- */

type DeviceStartResponse struct {
	DeviceCode      string `json:"deviceCode"`
	UserCode        string `json:"userCode"`
	VerificationURL string `json:"verificationUrl"`
	ExpiresIn       int    `json:"expiresIn"`
	Interval        int    `json:"interval"`
}

type DevicePollResponse struct {
	Status string `json:"status"`
	Token  string `json:"token"`
	User   struct {
		ID          string `json:"id"`
		Email       string `json:"email"`
		DisplayName string `json:"displayName"`
	} `json:"user"`
}

func (c *Client) StartDeviceAuth(deviceName string) (*DeviceStartResponse, error) {
	var out DeviceStartResponse
	err := c.do("POST", "/api/cli/device/start", map[string]string{"deviceName": deviceName}, &out)
	return &out, err
}

func (c *Client) PollDeviceAuth(deviceCode string) (*DevicePollResponse, error) {
	var out DevicePollResponse
	err := c.do("POST", "/api/cli/device/poll", map[string]string{"deviceCode": deviceCode}, &out)
	return &out, err
}

func (c *Client) Logout() error {
	return c.do("DELETE", "/api/auth/session", nil, nil)
}

/* ---------- User & Vault ---------- */

type MeResponse struct {
	User struct {
		ID          string `json:"id"`
		Email       string `json:"email"`
		DisplayName string `json:"displayName"`
	} `json:"user"`
	Vault struct {
		Setup           bool   `json:"setup"`
		Salt            string `json:"salt"`
		WrappedVaultKey string `json:"wrappedVaultKey"`
		Identity        struct {
			PublicKey          string `json:"publicKey"`
			WrappedIdentityKey string `json:"wrappedIdentityKey"`
		} `json:"identity"`
	} `json:"vault"`
}

func (c *Client) GetMe() (*MeResponse, error) {
	var out MeResponse
	err := c.do("GET", "/api/auth/me", nil, &out)
	return &out, err
}

func (c *Client) SetupVault(salt, wrappedVaultKey string) error {
	return c.do("POST", "/api/vault/setup", map[string]string{
		"salt":            salt,
		"wrappedVaultKey": wrappedVaultKey,
	}, nil)
}

func (c *Client) GetPublicKey(userID string) (string, error) {
	var out struct {
		PublicKey string `json:"publicKey"`
	}
	err := c.do("GET", "/api/users/"+url.PathEscape(userID)+"/public-key", nil, &out)
	return out.PublicKey, err
}

/* ---------- Repositories ---------- */

type Repo struct {
	ID         string `json:"id"`
	OwnerID    string `json:"owner_id"`
	Name       string `json:"name"`
	Slug       string `json:"slug"`
	WrappedKey string `json:"wrapped_key"`
	OrgID      string `json:"org_id"`
	Access     string `json:"access"`
	CreatedAt  string `json:"created_at"`
}

type RepoDetail struct {
	Repository      Repo   `json:"repository"`
	Access          string `json:"access"`
	ShareWrappedKey string `json:"shareWrappedKey"`
	SharerID        string `json:"sharerId"`
}

func (c *Client) ListRepos() ([]Repo, error) {
	var out struct {
		Repositories []Repo `json:"repositories"`
	}
	err := c.do("GET", "/api/repos", nil, &out)
	return out.Repositories, err
}

func (c *Client) CreateRepo(name, wrappedKey, orgID string) (*Repo, error) {
	payload := map[string]string{"name": name, "wrappedKey": wrappedKey}
	if orgID != "" {
		payload["orgId"] = orgID
	}
	var out struct {
		Repository Repo `json:"repository"`
	}
	err := c.do("POST", "/api/repos", payload, &out)
	return &out.Repository, err
}

func (c *Client) GetRepo(repoID string) (*RepoDetail, error) {
	var out RepoDetail
	err := c.do("GET", "/api/repos/"+url.PathEscape(repoID), nil, &out)
	return &out, err
}

/* ---------- Variables ---------- */

type VariableRow struct {
	ID          string `json:"id"`
	RepoID      string `json:"repo_id"`
	Branch      string `json:"branch"`
	Environment string `json:"environment"`
	FilePath    string `json:"file_path"`
	Name        string `json:"name"`
	Ciphertext  string `json:"ciphertext"`
	UpdatedAt   string `json:"updated_at"`
}

func (c *Client) ListVariables(repoID, branch, env string) ([]VariableRow, error) {
	qs := url.Values{}
	qs.Set("branch", branch)
	qs.Set("environment", env)
	var out struct {
		Variables []VariableRow `json:"variables"`
	}
	err := c.do("GET", "/api/repos/"+url.PathEscape(repoID)+"/variables?"+qs.Encode(), nil, &out)
	return out.Variables, err
}

func (c *Client) UpsertVariable(repoID, branch, env, filePath, name, ciphertext, message string) error {
	payload := map[string]string{
		"branch":      branch,
		"environment": env,
		"filePath":    filePath,
		"name":        name,
		"ciphertext":  ciphertext,
	}
	if message != "" {
		payload["message"] = message
	}
	return c.do("POST", "/api/repos/"+url.PathEscape(repoID)+"/variables", payload, nil)
}

func (c *Client) DeleteVariable(repoID, branch, env, name string) error {
	return c.do("DELETE", "/api/repos/"+url.PathEscape(repoID)+"/variables", map[string]string{
		"branch":      branch,
		"environment": env,
		"name":        name,
	}, nil)
}

/* ---------- Branches ---------- */

type BranchView struct {
	ID         string `json:"id"`
	Name       string `json:"name"`
	Protected  int    `json:"protected"`
	BaseBranch string `json:"base_branch"`
	CreatedAt  string `json:"created_at"`
	Counts     struct {
		Development int `json:"development"`
		Staging     int `json:"staging"`
		Production  int `json:"production"`
	} `json:"counts"`
}

type InitialVariable struct {
	Name        string `json:"name"`
	FilePath    string `json:"filePath"`
	Environment string `json:"environment"`
	Ciphertext  string `json:"ciphertext"`
}

func (c *Client) ListBranches(repoID string) ([]BranchView, error) {
	var out struct {
		Branches []BranchView `json:"branches"`
	}
	err := c.do("GET", "/api/repos/"+url.PathEscape(repoID)+"/branches", nil, &out)
	return out.Branches, err
}

func (c *Client) CreateBranch(repoID, name, baseBranch string, protected bool, initialVars []InitialVariable) error {
	return c.do("POST", "/api/repos/"+url.PathEscape(repoID)+"/branches", map[string]any{
		"name":             name,
		"baseBranch":       baseBranch,
		"protected":        protected,
		"initialVariables": initialVars,
	}, nil)
}

func (c *Client) SetBranchProtection(repoID, name string, protected bool) error {
	return c.do("PATCH", "/api/repos/"+url.PathEscape(repoID)+"/branches", map[string]any{
		"name":      name,
		"protected": protected,
	}, nil)
}

func (c *Client) DeleteBranch(repoID, name string) error {
	return c.do("DELETE", "/api/repos/"+url.PathEscape(repoID)+"/branches", map[string]string{
		"name": name,
	}, nil)
}

/* ---------- Commits & Pull Requests ---------- */

type CommitRow struct {
	ID          string `json:"id"`
	ShortSHA    string `json:"short_sha"`
	Branch      string `json:"branch"`
	Environment string `json:"environment"`
	AuthorEmail string `json:"author_email"`
	Message     string `json:"message"`
	ChangesJSON string `json:"changes_json"`
	CreatedAt   string `json:"created_at"`
}

func (c *Client) ListCommits(repoID, branch string) ([]CommitRow, error) {
	path := "/api/repos/" + url.PathEscape(repoID) + "/commits"
	if branch != "" {
		path += "?branch=" + url.QueryEscape(branch)
	}
	var out struct {
		Commits []CommitRow `json:"commits"`
	}
	err := c.do("GET", path, nil, &out)
	return out.Commits, err
}

func (c *Client) RollbackCommit(repoID, commitID string) (*CommitRow, error) {
	var out struct {
		Commit CommitRow `json:"commit"`
	}
	err := c.do("POST", "/api/repos/"+url.PathEscape(repoID)+"/commits", map[string]string{
		"commitId": commitID,
	}, &out)
	return &out.Commit, err
}

type PullRequestChange struct {
	Action     string  `json:"action"`
	Name       string  `json:"name"`
	FilePath   string  `json:"filePath"`
	Ciphertext *string `json:"ciphertext,omitempty"`
}

type PullRequestRow struct {
	ID     string `json:"id"`
	Number int    `json:"number"`
	Title  string `json:"title"`
	Status string `json:"status"`
}

func (c *Client) CreatePullRequest(repoID, title, description, sourceBranch, targetBranch, env string, changes []PullRequestChange) (*PullRequestRow, error) {
	var out struct {
		PullRequest PullRequestRow `json:"pullRequest"`
	}
	err := c.do("POST", "/api/repos/"+url.PathEscape(repoID)+"/pull-requests", map[string]any{
		"title":        title,
		"description":  description,
		"sourceBranch": sourceBranch,
		"targetBranch": targetBranch,
		"environment":  env,
		"changes":      changes,
	}, &out)
	return &out.PullRequest, err
}
