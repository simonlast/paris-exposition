# One line isn't built again

To change which trial stands beside the live page is one line in `tools/publish/beside.txt`, and GitHub built the whole site for it, 20 minutes and more. Now the job `site` looks for a stored build that was made from the very same sources, packages and tools, and takes that (`tools/publish/before.sh`). Everything else is checked as before.
