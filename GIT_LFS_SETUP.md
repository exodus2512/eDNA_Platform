# Git LFS Setup for DeepSea-AI

This repository contains automated scripts to detect and configure Git LFS for large files.

## Files Created

- `setup_git_lfs.py` - Python script that scans for large files (>50MB) and specific file types (.fasta, .fastq, .zip, .tar.gz, .blast)
- `setup_git_lfs.bat` - Windows batch script for complete Git LFS setup
- `setup_git_lfs.sh` - Unix/Linux shell script for complete Git LFS setup

## Detected Large Files

The scanner found **22 files** requiring Git LFS tracking:

### Large Files (>50MB):
- `env/Lib/site-packages/llvmlite/binding/llvmlite.dll` (84.52 MB)
- `env/Lib/site-packages/torch/lib/dnnl.lib` (662.09 MB)
- `env/Lib/site-packages/torch/lib/kineto.lib` (55.21 MB)
- `env/Lib/site-packages/torch/lib/torch_cpu.dll` (244.08 MB)
- `pipeline/data/reference/taxdb.btd` (163.24 MB)
- `pipeline/data/reference/taxonomy4blast.sqlite3` (82.25 MB)
- `pipeline/models/DNA_bert_6/pytorch_model.bin` (342.56 MB)

### File Types Tracked:
- All `.fasta` files (18 files found)

## Usage

### Windows:
```cmd
setup_git_lfs.bat
```

### Unix/Linux/macOS:
```bash
chmod +x setup_git_lfs.sh
./setup_git_lfs.sh
```

## What the Scripts Do

1. **Check/Install Git LFS** - Verifies Git LFS is installed
2. **Scan Repository** - Finds large files and specific file types
3. **Generate .gitattributes** - Creates LFS tracking configuration
4. **Initialize Git LFS** - Sets up LFS in the repository
5. **Track Files** - Adds files to LFS tracking
6. **Commit Changes** - Commits with message "Track large files with Git LFS"
7. **Push to Main** - Pushes changes to the main branch

## Manual Verification

After running the script, verify with:
```bash
git lfs ls-files
git lfs status
```

## Prerequisites

- Git LFS installed
- Python 3.x
- Git repository with remote origin configured