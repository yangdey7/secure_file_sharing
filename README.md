# Secure File Upload System

**Secure Files** is a browser-based file manager for documents and images. You can keep related files together, organize them into folders, and preview or download them when you need them.

The project demonstrates **DevSecOps** by showing how developers build security checks into an everyday feature. For example, Secure Files requires users to sign in before uploading a document. An automated test tries to upload a file while signed out, so developers can catch changes that accidentally remove that protection.

> **Use non-sensitive sample files.** This version is suitable for local demonstrations. Anyone with a direct file link can open it without signing in.

## Inside the app

| Page | What you can do |
| --- | --- |
| **Overview** | See how many files you have and how much space they take up across all your folders. |
| **Manage Files** | Create folders and subfolders, upload files, and open them in a new tab. Right-click a file to rename, download, or delete it. |

You can select multiple files at once. The limit is **5 MB per file**. Supported formats include JPEG and PNG images, PDFs, plain text, Word documents (DOCX), Excel workbooks (XLSX), and PowerPoint presentations (PPTX).

## Try it with a sample project

Imagine you're putting together a class presentation and want to keep your sources, illustrations, and slides together.

1. Select **Sign Up** to create a test account, then log in.
2. Open **Manage Files** and select **New Folder**. Name it *Class Presentation* and double-click it to open it.
3. Drag a sample image and slide deck onto the upload area. Right-click the slides and select **Download** to save a copy.
4. Create a *Research* subfolder, open it, and upload a sample PDF. Click the PDF to preview it in your browser.
5. Return to **Overview** to see how the uploads changed your file count and storage use.

Deleting a folder also removes every file and subfolder inside it.

## How the project approaches security

The app checks file types and sizes during upload. When someone downloads a file through the file manager, the app checks whether they own it or have administrator access.

During development, [automated tests](tests/) check that people can sign in, upload files, and manage folders. The [GitLab pipeline](.gitlab-ci.yml) also checks the application and the software it relies on for potential security issues.

**Why use sample files?** Direct links bypass the file manager's access checks. The app stores files without encryption and currently skips malware scans. The registration process also allows someone to request administrator access without approval.

## Run locally

<details>
<summary>Setup instructions for Node.js and MongoDB</summary>

Use Node.js 22 with npm and a running MongoDB instance. Clone the project and install its dependencies.

```sh
git clone https://gitlab.com/Yangdey/secure-file-upload-system.git
cd secure-file-upload-system
npm ci
```

Generate a random secret for your local installation.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Create a `.env` file in the project root. Replace the placeholder with the generated secret and adjust the database address if needed.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/secure_file_upload
JWT_SECRET=replace_with_generated_value
```

Run `npm run dev`. Once the terminal shows `MongoDB connected`, open [http://localhost:5000](http://localhost:5000). To run the automated tests, use `npm test`.

</details>

## License

[ISC](package.json)
