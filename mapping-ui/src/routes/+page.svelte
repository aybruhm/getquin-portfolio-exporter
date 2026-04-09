<svelte:options runes />

<script lang="ts">
    import type {
        MappingConfig,
        ColumnMapping,
        Transaction,
    } from "@getquin/portfolio-exporter-core";

    let platform = $state("MyPlatform");
    let headers = $state<ColumnMapping[]>([
        {
            csvColumn: "Date",
            getquinPath: "timestamp",
            transform: ["toDate", "formatDate"],
        },
    ]);

    let sampleData = $state("");
    let validationErrors = $state<Record<string, string>>({});
    let showPreview = $state(false);
    let previewData = $state<Record<string, any>[]>([]);
    let successMessage = $state("");
    let importError = $state("");

    /**
     * Validates the current mapping configuration.
     */
    function validateMapping() {
        validationErrors = {};

        // Check platform name
        if (!platform.trim()) {
            validationErrors["platform"] = "Platform name is required";
        }

        // Check headers
        if (headers.length === 0) {
            validationErrors["headers"] =
                "At least one column mapping is required";
            return false;
        }

        for (let i = 0; i < headers.length; i++) {
            const h = headers[i];
            const prefix = `column_${i}`;

            if (!h.csvColumn?.trim()) {
                validationErrors[`${prefix}_csvColumn`] =
                    "CSV column name is required";
            }

            if (!h.getquinPath?.trim() && !h.compute?.trim()) {
                validationErrors[`${prefix}_source`] =
                    "Either getquinPath or compute formula is required";
            }

            // Validate compute formula if present
            if (h.compute?.trim()) {
                const formula = h.compute.trim();
                // Check for basic syntax errors
                const openParens = (formula.match(/\(/g) || []).length;
                const closeParens = (formula.match(/\)/g) || []).length;
                if (openParens !== closeParens) {
                    validationErrors[`${prefix}_compute`] =
                        "Mismatched parentheses in formula";
                }
            }

            // Validate transforms if present
            if (h.transform && typeof h.transform === "string") {
                const validTransforms = [
                    "uppercase",
                    "lowercase",
                    "toNumber",
                    "toDate",
                    "formatDate",
                    "trim",
                ];
                if (!validTransforms.includes(h.transform)) {
                    validationErrors[`${prefix}_transform`] =
                        `Unknown transform: ${h.transform}`;
                }
            } else if (Array.isArray(h.transform)) {
                const validTransforms = [
                    "uppercase",
                    "lowercase",
                    "toNumber",
                    "toDate",
                    "formatDate",
                    "trim",
                ];
                for (const t of h.transform) {
                    if (typeof t === "string" && !validTransforms.includes(t)) {
                        validationErrors[`${prefix}_transform`] =
                            `Unknown transform: ${t}`;
                        break;
                    }
                }
            }
        }

        return Object.keys(validationErrors).length === 0;
    }

    function addColumn() {
        headers.push({
            csvColumn: "",
            getquinPath: "",
        });
    }

    function removeColumn(index: number) {
        headers.splice(index, 1);
        validationErrors = {};
    }

    function exportMapping() {
        if (!validateMapping()) {
            return;
        }

        const config: MappingConfig = {
            platform,
            headers: headers.filter((h) => h.csvColumn.trim() !== ""),
        };

        const blob = new Blob([JSON.stringify(config, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${platform.toLowerCase().replace(/\s+/g, "-")}-mapping.json`;
        a.click();
        URL.revokeObjectURL(url);

        successMessage = "Mapping exported successfully!";
        setTimeout(() => {
            successMessage = "";
        }, 3000);
    }

    function importMapping(event: Event) {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const config = JSON.parse(
                    e.target?.result as string,
                ) as MappingConfig;
                platform = config.platform;
                headers = config.headers;
                importError = "";
                successMessage = "Mapping imported successfully!";
                setTimeout(() => {
                    successMessage = "";
                }, 3000);
            } catch (error) {
                importError = `Failed to parse JSON: ${error instanceof Error ? error.message : "Unknown error"}`;
            }
        };
        reader.readAsText(file);
    }

    async function previewWithSampleData() {
        if (!sampleData.trim()) {
            importError = "Please paste sample transaction JSON";
            return;
        }

        if (!validateMapping()) {
            return;
        }

        try {
            const sampleTx = JSON.parse(sampleData);
            // Lazy-load transform at runtime
            const { transform } =
                await import("@getquin/portfolio-exporter-core");

            const config: MappingConfig = {
                platform,
                headers,
            };

            previewData = transform([sampleTx], config);
            showPreview = true;
            importError = "";
        } catch (error) {
            importError = `Preview failed: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
    }

    function copyToClipboard() {
        if (!validateMapping()) {
            return;
        }

        const config: MappingConfig = {
            platform,
            headers: headers.filter((h) => h.csvColumn.trim() !== ""),
        };

        const json = JSON.stringify(config, null, 2);
        navigator.clipboard.writeText(json).then(() => {
            successMessage = "Mapping copied to clipboard!";
            setTimeout(() => {
                successMessage = "";
            }, 3000);
        });
    }

    function saveToExtension() {
        if (!validateMapping()) {
            return;
        }

        const config: MappingConfig = {
            platform,
            headers: headers.filter((h) => h.csvColumn.trim() !== ""),
        };

        // Save to browser storage via chrome.storage API
        if (typeof chrome !== "undefined" && chrome?.storage) {
            chrome.storage.sync.set(
                {
                    [`mapping_${platform.toLowerCase().replace(/\s+/g, "_")}`]:
                        config,
                },
                () => {
                    if (chrome.runtime.lastError) {
                        importError = `Failed to save: ${chrome.runtime.lastError.message}`;
                    } else {
                        successMessage = "Mapping saved to extension storage!";
                        setTimeout(() => {
                            successMessage = "";
                        }, 3000);
                    }
                },
            );
        } else {
            importError = "Extension storage not available";
        }
    }
</script>

<main class="container">
    <header>
        <h1>Getquin Mapping Creator</h1>
        <p>
            Create custom mapping configurations for exporting to different
            platforms.
        </p>
    </header>

    {#if successMessage}
        <div class="success-message" role="status" aria-live="polite">
            {successMessage}
        </div>
    {/if}

    {#if importError}
        <div class="error-message" role="alert" aria-live="assertive">
            {importError}
        </div>
    {/if}

    <div class="form-group">
        <label for="platform-input">
            <span class="required">*</span> Platform Name:
        </label>
        <input
            id="platform-input"
            type="text"
            bind:value={platform}
            placeholder="e.g., MyInvestmentApp"
            aria-describedby="platform-error"
        />
        {#if validationErrors["platform"]}
            <span id="platform-error" class="error-text"
                >{validationErrors["platform"]}</span
            >
        {/if}
    </div>

    <div class="section">
        <div class="section-header">
            <h2>Column Mappings</h2>
            <p class="section-description">
                Define how Getquin fields map to your CSV columns
            </p>
        </div>

        {#if validationErrors["headers"]}
            <div class="error-box">
                {validationErrors["headers"]}
            </div>
        {/if}

        <div class="columns-list">
            {#each headers as header, index}
                <fieldset class="column-mapping" id="column-{index}">
                    <legend>Column {index + 1}</legend>

                    <div class="form-row">
                        <label for="csv-column-{index}">
                            <span class="required">*</span> CSV Column Name:
                        </label>
                        <input
                            id="csv-column-{index}"
                            bind:value={header.csvColumn}
                            placeholder="e.g., Date"
                            aria-describedby="csv-error-{index}"
                        />
                        {#if validationErrors[`column_${index}_csvColumn`]}
                            <span id="csv-error-{index}" class="error-text"
                                >{validationErrors[
                                    `column_${index}_csvColumn`
                                ]}</span
                            >
                        {/if}
                    </div>

                    <div class="form-row">
                        <label for="getquin-path-{index}">
                            Getquin Field Path:
                        </label>
                        <input
                            id="getquin-path-{index}"
                            bind:value={header.getquinPath}
                            placeholder="e.g., instrument.ticker"
                            aria-describedby="source-error-{index}"
                        />
                        <small
                            >Use dot notation for nested fields (e.g.,
                            instrument.ticker)</small
                        >
                    </div>

                    <div class="form-row">
                        <label for="compute-{index}"> Compute Formula: </label>
                        <input
                            id="compute-{index}"
                            bind:value={header.compute}
                            placeholder="e.g., (units * price) + costs"
                            aria-describedby="compute-error-{index}"
                        />
                        <small
                            >Allowed fields: units, price, costs, taxes. Allowed
                            operators: +, -, *, /, ()</small
                        >
                        {#if validationErrors[`column_${index}_compute`]}
                            <span id="compute-error-{index}" class="error-text"
                                >{validationErrors[
                                    `column_${index}_compute`
                                ]}</span
                            >
                        {/if}
                        {#if validationErrors[`column_${index}_source`]}
                            <span id="source-error-{index}" class="error-text"
                                >{validationErrors[
                                    `column_${index}_source`
                                ]}</span
                            >
                        {/if}
                    </div>

                    <div class="form-row">
                        <label for="transform-{index}">
                            Transform Function:
                        </label>
                        <input
                            id="transform-{index}"
                            bind:value={header.transform}
                            placeholder="e.g., uppercase, lowercase, toDate, formatDate"
                            aria-describedby="transform-error-{index}"
                        />
                        <small
                            >Options: uppercase, lowercase, toNumber, toDate,
                            formatDate, trim</small
                        >
                        {#if validationErrors[`column_${index}_transform`]}
                            <span
                                id="transform-error-{index}"
                                class="error-text"
                                >{validationErrors[
                                    `column_${index}_transform`
                                ]}</span
                            >
                        {/if}
                    </div>

                    <div class="form-row">
                        <label for="default-{index}"> Default Value: </label>
                        <input
                            id="default-{index}"
                            bind:value={header.default}
                            placeholder="Fallback if field missing"
                        />
                    </div>

                    <button
                        class="remove-btn"
                        type="button"
                        on:click={() => removeColumn(index)}
                        aria-label="Remove column {index + 1}"
                    >
                        Remove Column
                    </button>
                </fieldset>
            {/each}
        </div>

        <button class="add-btn" type="button" on:click={addColumn}>
            Add Column
        </button>
    </div>

    <div class="section">
        <div class="section-header">
            <h2>Sample Data Preview</h2>
            <p class="section-description">
                Paste a sample transaction to test your mapping
            </p>
        </div>

        <div class="form-group">
            <label for="sample-data">Sample Transaction JSON:</label>
            <textarea
                id="sample-data"
                bind:value={sampleData}
                placeholder="Paste a sample transaction object here..."
                rows="6"
            ></textarea>
        </div>

        <button
            type="button"
            class="preview-btn"
            on:click={previewWithSampleData}
        >
            Preview with Sample Data
        </button>

        {#if showPreview && previewData.length > 0}
            <div class="preview-box">
                <h3>Preview Result:</h3>
                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                {#each Object.keys(previewData[0]) as key}
                                    <th>{key}</th>
                                {/each}
                            </tr>
                        </thead>
                        <tbody>
                            {#each previewData as row}
                                <tr>
                                    {#each Object.keys(row) as key}
                                        <td>{row[key] ?? "N/A"}</td>
                                    {/each}
                                </tr>
                            {/each}
                        </tbody>
                    </table>
                </div>
            </div>
        {/if}
    </div>

    <div class="actions">
        <div class="actions-group">
            <button class="export-btn" type="button" on:click={exportMapping}>
                Download Mapping JSON
            </button>
            <button class="copy-btn" type="button" on:click={copyToClipboard}>
                Copy to Clipboard
            </button>
        </div>

        <div class="actions-group">
            <label class="file-input-label">
                <input type="file" accept=".json" on:change={importMapping} />
                Import Mapping
            </label>
            <button
                class="save-extension-btn"
                type="button"
                on:click={saveToExtension}
            >
                Save to Extension
            </button>
        </div>
    </div>
</main>

<style>
    :global(body) {
        margin: 0;
        padding: 0;
        background: #f5f5f5;
    }

    .container {
        max-width: 900px;
        margin: 0 auto;
        padding: 20px;
        font-family:
            -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen,
            Ubuntu, Cantarell, sans-serif;
        background: white;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    header {
        margin-bottom: 30px;
        border-bottom: 2px solid #f0f0f0;
        padding-bottom: 20px;
    }

    header h1 {
        margin: 0 0 10px 0;
        font-size: 28px;
        color: #333;
    }

    header p {
        margin: 0;
        color: #666;
        font-size: 14px;
    }

    .form-group {
        margin-bottom: 20px;
    }

    label {
        display: block;
        margin-bottom: 8px;
        font-weight: 500;
        color: #333;
        font-size: 14px;
    }

    .required {
        color: #e74c3c;
        margin-right: 4px;
    }

    input,
    textarea {
        width: 100%;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 4px;
        font-family: inherit;
        font-size: 14px;
        box-sizing: border-box;
        transition: border-color 0.3s ease;
    }

    input:focus,
    textarea:focus {
        outline: none;
        border-color: #2196f3;
        box-shadow: 0 0 0 3px rgba(33, 150, 243, 0.1);
    }

    textarea {
        resize: vertical;
        font-family: "Monaco", "Courier New", monospace;
        font-size: 12px;
    }

    small {
        display: block;
        margin-top: 4px;
        color: #999;
        font-size: 12px;
    }

    .error-text {
        display: block;
        color: #e74c3c;
        font-size: 12px;
        margin-top: 4px;
    }

    .error-message {
        background: #fff3cd;
        border: 1px solid #ffc107;
        border-radius: 4px;
        padding: 12px;
        margin-bottom: 20px;
        color: #856404;
        font-size: 14px;
    }

    .error-box {
        background: #f8d7da;
        border: 1px solid #f5c6cb;
        border-radius: 4px;
        padding: 12px;
        color: #721c24;
        margin-bottom: 15px;
        font-size: 14px;
    }

    .success-message {
        background: #d4edda;
        border: 1px solid #c3e6cb;
        border-radius: 4px;
        padding: 12px;
        margin-bottom: 20px;
        color: #155724;
        font-size: 14px;
    }

    .section {
        margin: 30px 0;
        padding: 20px;
        background: #f9f9f9;
        border-radius: 6px;
        border-left: 4px solid #2196f3;
    }

    .section-header {
        margin-bottom: 20px;
    }

    .section-header h2 {
        margin: 0 0 8px 0;
        font-size: 18px;
        color: #333;
    }

    .section-description {
        margin: 0;
        color: #999;
        font-size: 13px;
    }

    .columns-list {
        margin-bottom: 20px;
    }

    .column-mapping {
        border: 1px solid #ddd;
        padding: 15px;
        margin-bottom: 15px;
        border-radius: 6px;
        background: white;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
    }

    .column-mapping legend {
        font-weight: 600;
        font-size: 14px;
        margin-bottom: 12px;
        padding: 0 8px;
        color: #333;
    }

    .form-row {
        margin-bottom: 15px;
    }

    .form-row:last-child {
        margin-bottom: 0;
    }

    .add-btn {
        background: #4caf50;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: background 0.3s ease;
        width: 100%;
    }

    .add-btn:hover {
        background: #45a049;
    }

    .add-btn:active {
        transform: scale(0.98);
    }

    .remove-btn {
        background: #f44336;
        color: white;
        border: none;
        padding: 8px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 13px;
        margin-top: 10px;
        transition: background 0.3s ease;
    }

    .remove-btn:hover {
        background: #da190b;
    }

    .preview-btn {
        background: #ff9800;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: background 0.3s ease;
    }

    .preview-btn:hover {
        background: #e68900;
    }

    .preview-box {
        margin-top: 20px;
        padding: 15px;
        background: white;
        border-radius: 4px;
        border: 1px solid #ddd;
    }

    .preview-box h3 {
        margin-top: 0;
        margin-bottom: 15px;
        font-size: 14px;
        color: #333;
    }

    .table-wrapper {
        overflow-x: auto;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
    }

    table th {
        background: #f0f0f0;
        padding: 8px;
        text-align: left;
        font-weight: 600;
        border-bottom: 2px solid #ddd;
        color: #333;
    }

    table td {
        padding: 8px;
        border-bottom: 1px solid #eee;
        word-break: break-word;
    }

    table tr:hover {
        background: #fafafa;
    }

    .actions {
        margin-top: 30px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 20px;
    }

    .actions-group {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .export-btn,
    .copy-btn,
    .save-extension-btn {
        color: white;
        border: none;
        padding: 12px 24px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.3s ease;
        text-align: center;
        text-decoration: none;
        display: inline-block;
    }

    .export-btn {
        background: #2196f3;
    }

    .export-btn:hover {
        background: #0b7dda;
    }

    .copy-btn {
        background: #9c27b0;
    }

    .copy-btn:hover {
        background: #7b1fa2;
    }

    .save-extension-btn {
        background: #00bcd4;
    }

    .save-extension-btn:hover {
        background: #0097a7;
    }

    .file-input-label {
        background: #673ab7;
        color: white;
        border: none;
        padding: 12px 24px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: background 0.3s ease;
        text-align: center;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .file-input-label:hover {
        background: #5e35b1;
    }

    .file-input-label input {
        display: none;
    }

    @media (max-width: 600px) {
        .container {
            padding: 16px;
        }

        header h1 {
            font-size: 22px;
        }

        .actions {
            grid-template-columns: 1fr;
        }

        .actions-group {
            flex-direction: column;
        }
    }
</style>
