# Claude Uploaded Files Bulk Deleter

A browser-console utility for bulk managing and deleting uploaded files from [Claude.ai](https://claude.ai/).

Instead of deleting uploaded files individually, this script provides a floating interface that lets you scan, search, select and delete multiple files sequentially.

No browser extensions, external libraries or additional installations required.

## Features

- **Automatic scanning** – Finds uploaded files and loads additional entries using Claude's "Load more" button.
- **Search and filtering** – Search files by filename, upload date, size and other displayed details.
- **Bulk selection** – Select individual files, select all files or clear your selection.
- **Sequential deletion** – Deletes selected files one at a time.
- **Confirmation safeguards** – Checks the confirmation popup and verifies the intended filename before deleting.
- **Deletion verification** – Checks whether a file has disappeared before proceeding to the next one.
- **Progress tracking** – Displays deletion progress and activity logs.
- **Stop control** – Stops the deletion process safely after the current operation.
- **Duplicate filename support** – Uses complete table-row details to distinguish files with identical names.
- **Floating interface** – Provides a convenient control panel directly on the Claude website.

## Requirements

- Google Chrome or another Chromium-based browser.
- Access to a Claude account.
- Claude's Uploaded Files settings page.

## Usage

### 1. Open Claude's Uploaded Files page

Navigate to:

[Claude – Uploaded Files Settings](https://claude.ai/new#settings/data-privacy-controls/uploaded-files)

If necessary, sign in and navigate to **Settings → Privacy → Uploaded files**.

### 2. Open Developer Tools

1. Press `F12` or `Ctrl + Shift + J`.
2. Open the **Console** tab.

### 3. Run the script

1. Open the `script.js` file.
2. Copy its entire contents.
3. Paste the code into the browser console.
4. Press `Enter`.

The Bulk Deleter interface should appear on the page.

### 4. Scan uploaded files

Click **Scan all files**.

The script will automatically load additional entries where possible and populate the file list.

### 5. Select files

You can:
- Select individual files using their checkboxes.
- Use **Select all** to select every scanned file.
- Use **Clear selection** to deselect everything.
- Search for specific files using the search field.

### 6. Delete selected files

1. Click **Delete selected files**.
2. Review the number of files selected.
3. Type `DELETE` into the confirmation prompt.
4. Allow the script to process the selected files.

The script verifies each deletion before proceeding.

Use **Stop deletion** if you want to interrupt the process.

## Safety precautions

This tool interacts directly with Claude's website interface. It is not an official Claude feature or API.

The script includes several safeguards:

- Requires the user to type `DELETE` before starting.
- Checks that the confirmation popup refers to the intended filename.
- Stops if the expected confirmation popup cannot be found.
- Verifies that the file disappears from the uploaded-files list.
- Processes files sequentially instead of triggering multiple deletions simultaneously.

**Important:** Deleting an uploaded file does not remove text that has already been extracted into a conversation. Refer to Claude's data-retention information for further details.

Always review your selection before confirming deletion. Deleted files may not be recoverable.

## Limitations

- The script depends on Claude's current website structure and may need updates if the interface changes.
- Scanning depends on the availability and behaviour of the **Load more** button.
- Files that are not loaded or accessible through the current interface may not be included in the scan.
- Duplicate filenames are distinguished using their displayed row details. If two rows have identical details, the script may not be able to distinguish them reliably.
- The tool requires the Uploaded Files settings page to remain open while it runs.
- Browser interruptions, network issues or website changes may interrupt deletion.

## Troubleshooting

| Problem | Possible solution |
|---|---|
| Interface does not appear | Refresh Claude and run the script again. |
| Files are not detected | Check that you are on the Uploaded Files settings page. |
| Scan appears incomplete | Check whether the Load more button is still available and try scanning again. |
| Deletion stops unexpectedly | Review the activity log and try again after checking the affected file. |
| Confirmation popup is not detected | Claude may have changed its interface. The script intentionally stops rather than guessing. |

## Disclaimer

This project is an independent, community-made browser-console utility. It is not affiliated with, endorsed by or maintained by Anthropic.

Use it at your own risk. The author is not responsible for accidental deletion, data loss or changes to Claude's website that affect the script.

## License

See the repository's `LICENSE` file for licensing information.
