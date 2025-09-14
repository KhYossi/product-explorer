#!/bin/bash

# Quality Check Script
# Runs comprehensive quality checks for the codebase

echo "🔍 Starting comprehensive quality checks..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print status
print_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ $2${NC}"
    else
        echo -e "${RED}✗ $2${NC}"
        return 1
    fi
}

# Type checking
echo -e "\n${YELLOW}Running TypeScript type checking...${NC}"
npm run type-check
print_status $? "Type checking"
TYPE_CHECK_RESULT=$?

# Linting
echo -e "\n${YELLOW}Running ESLint...${NC}"
npm run lint
print_status $? "ESLint"
LINT_RESULT=$?

# Formatting check
echo -e "\n${YELLOW}Checking code formatting...${NC}"
npm run format:check
print_status $? "Prettier formatting"
FORMAT_RESULT=$?

# Security audit
echo -e "\n${YELLOW}Running security audit...${NC}"
npm run audit
print_status $? "Security audit" || true  # Don't fail on audit warnings

# Build test
echo -e "\n${YELLOW}Testing build...${NC}"
npm run build
print_status $? "Build test"
BUILD_RESULT=$?

# Calculate overall result
OVERALL_RESULT=$((TYPE_CHECK_RESULT + LINT_RESULT + FORMAT_RESULT + BUILD_RESULT))

echo -e "\n========================================"
if [ $OVERALL_RESULT -eq 0 ]; then
    echo -e "${GREEN}🎉 All quality checks passed!${NC}"
    echo -e "Your code is ready for commit/deploy."
else
    echo -e "${RED}❌ Some quality checks failed.${NC}"
    echo -e "Please fix the issues above before committing."
    echo -e "\nQuick fixes:"
    echo -e "  - Run 'npm run quality:fix' to auto-fix linting and formatting"
    echo -e "  - Check TypeScript errors and fix manually"
    echo -e "  - Review build errors and resolve dependencies"
fi
echo "========================================"

exit $OVERALL_RESULT