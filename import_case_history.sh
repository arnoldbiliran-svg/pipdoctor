#!/bin/bash

set -e

IMPORT="$HOME/Downloads/pipdoctor-import"

echo "========================================="
echo " PipDoctor - Case History Import"
echo "========================================="
echo

if [ ! -d "$IMPORT" ]; then
    echo "Import folder not found:"
    echo "$IMPORT"
    exit 1
fi

echo "Creating project folders..."
mkdir -p engineering/architecture
mkdir -p engineering/bootstrap
mkdir -p engineering/standards
mkdir -p src/components
mkdir -p src/lib

echo
echo "Installing Architecture documents..."

cp "$IMPORT/ADR-001 Opportunity Identity.md" engineering/architecture/
cp "$IMPORT/ADR-002 Journal Philosophy.md" engineering/architecture/
cp "$IMPORT/ADR-003 Confidence Scoring.md" engineering/architecture/
cp "$IMPORT/ADR-004 Prescription Lifecycle.md" engineering/architecture/
cp "$IMPORT/ADR-005 Asset Abstraction.md" engineering/architecture/
cp "$IMPORT/ADR-006 Case History.md" engineering/architecture/

echo
echo "Installing Bootstrap documents..."

cp "$IMPORT/CURRENT_STATE.md" engineering/bootstrap/
cp "$IMPORT/ROADMAP.md" engineering/bootstrap/
cp "$IMPORT/SESSION_HISTORY.md" engineering/bootstrap/

echo
echo "Installing Standards..."

cp "$IMPORT/CODING_STANDARD.md" engineering/standards/
cp "$IMPORT/DOCUMENTATION_STANDARD.md" engineering/standards/
cp "$IMPORT/GIT_STANDARD.md" engineering/standards/
cp "$IMPORT/UI_GUIDELINES.md" engineering/standards/

echo
echo "Installing Source Code..."

cp "$IMPORT/App.jsx" src/
cp "$IMPORT/DiagnosisReport.jsx" src/components/
cp "$IMPORT/caseHistory.js" src/lib/

echo
echo "========================================="
echo " Import completed."
echo "========================================="
echo

git status

echo
echo "Next recommended steps:"
echo "-----------------------------------------"
echo "git diff --stat"
echo "npm run build"
echo "npm run dev"
echo
