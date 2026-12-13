VERSION ?= $(shell cat ../VERSION)
LDFLAGS := -s -w -X main.Version=$(VERSION)

.PHONY: build test vet build-all clean

build:
	mkdir -p bin
	go build -ldflags "$(LDFLAGS)" -o bin/renv ./cmd/renv

test:
	go test -v ./...

vet:
	go vet ./...

build-all:
	mkdir -p dist
	CGO_ENABLED=0 GOOS=linux   GOARCH=amd64 go build -ldflags "$(LDFLAGS)" -o dist/renv-linux-amd64       ./cmd/renv
	CGO_ENABLED=0 GOOS=linux   GOARCH=arm64 go build -ldflags "$(LDFLAGS)" -o dist/renv-linux-arm64       ./cmd/renv
	CGO_ENABLED=0 GOOS=darwin  GOARCH=amd64 go build -ldflags "$(LDFLAGS)" -o dist/renv-darwin-amd64      ./cmd/renv
	CGO_ENABLED=0 GOOS=darwin  GOARCH=arm64 go build -ldflags "$(LDFLAGS)" -o dist/renv-darwin-arm64      ./cmd/renv
	CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -ldflags "$(LDFLAGS)" -o dist/renv-windows-amd64.exe ./cmd/renv
	CGO_ENABLED=0 GOOS=windows GOARCH=arm64 go build -ldflags "$(LDFLAGS)" -o dist/renv-windows-arm64.exe ./cmd/renv
	cd dist && for f in renv-*; do sha256sum "$$f" > "$$f.sha256"; done

clean:
	rm -rf bin dist
