# PowerShell Script: Automates deployment to Google Apps Script and Git.

param(
    [Parameter(Mandatory=$true)]
    [string]$CommitMessage
)

# Stop immediately if an error occurs.
$ErrorActionPreference = "Stop"

# 1. Check if commit message is provided.
if ([string]::IsNullOrWhiteSpace($CommitMessage)) {
    Write-Host "Commit message cannot be empty. Aborting script." -ForegroundColor Red
    exit
}

# 2. Push to Google Apps Script project using clasp.
try {
    Write-Host "====== 1/4: Starting 'clasp push'... ======" -ForegroundColor Cyan
    clasp push
    Write-Host "====== 'clasp push' completed successfully. ======" -ForegroundColor Green
}
catch {
    Write-Host "====== 'clasp push' failed. Aborting script. ======" -ForegroundColor Red
    Write-Error $_
    exit
}

# 3. Stage all changes in Git.
try {
    Write-Host "====== 2/4: Staging all changes with 'git add .' ======" -ForegroundColor Cyan
    git add .
    Write-Host "====== 'git add' completed successfully. ======" -ForegroundColor Green
}
catch {
    Write-Host "====== 'git add' failed. Aborting script. ======" -ForegroundColor Red
    Write-Error $_
    exit
}

# 4. Commit changes with the provided message.
try {
    Write-Host "====== 3/4: Committing changes... ======" -ForegroundColor Cyan
    git commit -m "$CommitMessage"
    Write-Host "====== 'git commit' completed successfully. ======" -ForegroundColor Green
}
catch {
    # If there's nothing to commit, treat it as a success and continue.
    if ($_.Exception.Message -like "*nothing to commit, working tree clean*") {
        Write-Host "====== No changes to commit. Skipping commit. ======" -ForegroundColor Yellow
    }
    else {
        Write-Host "====== 'git commit' failed. Aborting script. ======" -ForegroundColor Red
        Write-Error $_
        exit
    }
}

# 5. Push changes to the remote repository.
try {
    Write-Host "====== 4/4: Pushing to remote repository with 'git push'... ======" -ForegroundColor Cyan
    git push --set-upstream origin master
    Write-Host "====== 'git push' completed successfully. ======" -ForegroundColor Green
}
catch {
    Write-Host "====== 'git push' failed. Please check your remote repository and credentials. ======" -ForegroundColor Red
    Write-Error $_
    exit
}

Write-Host "Deployment script finished successfully!" -ForegroundColor Magenta
