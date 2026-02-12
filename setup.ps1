# PowerShell Script: Bootstrap script for project initialization.

# Stop immediately if an error occurs.
$ErrorActionPreference = "Stop"

# --- Function Definitions ---

# Loads environment variables from a .env file.
function Load-EnvVariables {
    $envPath = Join-Path $PSScriptRoot ".env"
    if (-not (Test-Path $envPath)) {
        Write-Warning "'.env' file not found. Some features may not work."
        return
    }

    Get-Content $envPath | ForEach-Object {
        $line = $_.Trim()
        # Skip comments and empty lines.
        if ($line -like "#*" -or [string]::IsNullOrWhiteSpace($line)) {
            return
        }

        # Use regex to find KEY=VALUE pairs.
        if ($line -match "^([\w.-]+)=(.*)") {
            $key = $Matches[1]
            $value = $Matches[2].Trim()

            # Trim quotes (double or single) from the value.
            if ($value -match "^""(.*)""$" -or $value -match "^'(.*)'$") {
                $value = $Matches[1]
            }

            # Set environment variable for the current PowerShell process.
            [Environment]::SetEnvironmentVariable($key, $value, "Process")
            Write-Host "[.env] Loaded variable '$key'." -ForegroundColor DarkGray
        }
    }
}


# --- Main Logic ---

# 1. Load .env file
Write-Host "====== 1/4: Loading environment variables from .env file... ======" -ForegroundColor Cyan
Load-EnvVariables

# 2. Check for @google/clasp installation
Write-Host "====== 2/4: Checking for @google/clasp installation... ======" -ForegroundColor Cyan
$claspInstalled = Get-Command -Name clasp -ErrorAction SilentlyContinue
if (-not $claspInstalled) {
    Write-Warning "'clasp' is not installed."
    $installChoice = Read-Host "Install 'npm install -g @google/clasp' globally now? (y/n)"
    if ($installChoice -eq 'y') {
        try {
            npm install -g @google/clasp
            Write-Host "'clasp' has been installed successfully." -ForegroundColor Green
        }
        catch {
            Write-Error "Error installing 'clasp'. Please check if npm is installed and you have an internet connection."
            exit
        }
    }
    else {
        Write-Warning "Some script features will be limited because clasp is not installed."
    }
}
else {
    Write-Host "'clasp' is already installed." -ForegroundColor Green
}


# 3. Configure Git remote
Write-Host "====== 3/4: Configuring Git remote... ======" -ForegroundColor Cyan
if (Test-Path ".git") {
    $gitRemoteExists = git remote | Where-Object { $_ -eq "origin" }
    if (-not $gitRemoteExists) {
        if ($env:GITHUB_REPO_URL) {
            try {
                git remote add origin $env:GITHUB_REPO_URL
                Write-Host "Git remote 'origin' has been set to: $($env:GITHUB_REPO_URL)" -ForegroundColor Green
            }
            catch {
                Write-Error "Error setting Git remote."
                exit
            }
        }
        else {
            Write-Warning "'GITHUB_REPO_URL' is not defined in .env; cannot set Git remote."
        }
    }
    else {
        Write-Host "Git remote 'origin' already exists." -ForegroundColor Green
    }
}
else {
    Write-Warning "This is not a Git repository. Skipping remote configuration. Please run 'git init' first."
}


# 4. Clone Google Apps Script project
Write-Host "====== 4/4: Cloning Google Apps Script project... ======" -ForegroundColor Cyan
if (-not (Test-Path ".clasp.json")) {
    if ($env:SCRIPT_ID) {
        Write-Host "Running 'clasp clone'..."
        try {
            # Execute clasp clone and capture output.
            clasp clone $env:SCRIPT_ID

            # Verify that the clone operation actually created the file.
            if (-not (Test-Path ".clasp.json")) {
                throw "Command 'clasp clone' finished, but '.clasp.json' was not created. Please run 'clasp login' manually and try again."
            }

            Write-Host "Project cloned successfully. '.clasp.json' has been created." -ForegroundColor Green
        }
        catch {
            Write-Error "Error during 'clasp clone'. $_"
            Write-Error "Please ensure SCRIPT_ID is valid and you have successfully run 'clasp login'."
            exit
        }
    }
    else {
        Write-Warning "'SCRIPT_ID' is not defined in .env; cannot run 'clasp clone'."
    }
}
else {
    Write-Host "'.clasp.json' already exists, assuming project is already cloned." -ForegroundColor Green
}

Write-Host "Project setup script finished successfully!" -ForegroundColor Magenta
