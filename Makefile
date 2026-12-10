.PHONY: help install dev dev-host build preview preview-host clean lint lint-fix format format-check copy-calico

# Default target - shows help
help:
	@echo "Available commands:"
	@echo "  make install     - Install dependencies"
	@echo "  make dev         - Start dev server (localhost only)"
	@echo "  make dev-host    - Start dev server on all hosts (for mobile development)"
	@echo "  make build       - Build for production"
	@echo "  make preview     - Preview production build"
	@echo "  make preview-host - Preview production build on all hosts"
	@echo "  make clean       - Clean build artifacts (dist/, .astro/)"
	@echo "  make lint        - Run CSS linter"
	@echo "  make lint-fix    - Fix CSS linting issues"
	@echo "  make format      - Format code with prettier"
	@echo "  make format-check - Check code formatting"
	@echo "  make copy-calico  - Copy calico-visualiser from pre-built source"

# Install dependencies
install:
	pnpm install

# Start dev server (localhost only)
dev:
	pnpm dev

# Start dev server on all hosts (for mobile development)
dev-host:
	pnpm dev --host 0.0.0.0

# Build for production
build: copy-calico
	pnpm build

# Google Analytics tracking ID
GA_ID = G-P20LFSLH20
# Hosts Google Analytics needs in the visualiser's Content-Security-Policy
GA_SCRIPT_SRC = https://www.googletagmanager.com
GA_IMG_SRC = https://*.google-analytics.com https://*.googletagmanager.com

# Copy calico-visualiser from pre-built source
copy-calico:
	rm -rf public/calico-visualiser
	cp -r ../calico-policy-visualiser/dist public/calico-visualiser
	sed -i '/calico-visualiser\//!{s|href="/|href="/calico-visualiser/|g; s|src="/|src="/calico-visualiser/|g}' \
		public/calico-visualiser/index.html
	# The visualiser enforces a Content-Security-Policy meta tag (one line). Fail if
	# the build has none, then relax it for Google Analytics: allow the GA hosts and
	# drop Trusted Types, because gtag.js writes to DOM script sinks.
	grep -q '<meta http-equiv="Content-Security-Policy"' public/calico-visualiser/index.html
	sed -i "/http-equiv=\"Content-Security-Policy\"/{s|script-src 'self'|& $(GA_SCRIPT_SRC)|; s|img-src 'self' data:|& $(GA_IMG_SRC)|; s|; require-trusted-types-for 'script'||;}" \
		public/calico-visualiser/index.html
	grep -qF "script-src 'self' $(GA_SCRIPT_SRC);" public/calico-visualiser/index.html
	grep -qF "img-src 'self' data: $(GA_IMG_SRC);" public/calico-visualiser/index.html
	! grep -q 'require-trusted-types-for' public/calico-visualiser/index.html
	# The gtag config is a same-origin file: the CSP allows no inline scripts.
	# page_location drops the query string and hash, which can carry a policy
	# (?policy=, ?url=, #policy=).
	printf '%s\n' \
		'window.dataLayer=window.dataLayer||[];' \
		'function gtag(){dataLayer.push(arguments);}' \
		'gtag("js",new Date());' \
		'gtag("config","$(GA_ID)",{page_location:location.origin+location.pathname});' \
		> public/calico-visualiser/ga-init.js
	# Inject Google Analytics scripts after </title>
	sed -i '/<\/title>/a\\    <!-- Google Analytics -->\n    <script async src="https://www.googletagmanager.com/gtag/js?id=$(GA_ID)"></script>\n    <script src="/calico-visualiser/ga-init.js"></script>' \
		public/calico-visualiser/index.html

# Preview production build
preview:
	pnpm preview

# Preview production build on all hosts
preview-host:
	pnpm preview --host 0.0.0.0

# Clean build artifacts
clean:
	rm -rf dist/ .astro/

# Run CSS linter
lint:
	stylelint "src/**/*.css"

# Fix CSS linting issues
lint-fix:
	stylelint "src/**/*.css" --fix

# Format code with prettier
format:
	prettier --write "src/**/*.{ts,astro,css}"

# Check code formatting
format-check:
	prettier --check "src/**/*.{ts,astro,css}"
