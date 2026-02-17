/**
 * Copy text to clipboard
 * @param text Text to copy
 * @returns Promise<boolean> - true if successful, false otherwise
 */
export async function copyToClipboard(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        } else {
            // Fallback for older browsers or non-secure contexts
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            const successful = document.execCommand('copy');
            textArea.remove();
            return successful;
        }
    } catch (err) {
        console.error('Failed to copy text:', err);
        return false;
    }
}

/**
 * Generate SSH command string
 * @param username SSH username
 * @param host Server hostname or IP address
 * @param port SSH port (default: 22)
 * @returns SSH command string
 */
export function generateSSHCommand(username: string, host: string, port: number = 22): string {
    if (port === 22) {
        return `ssh ${username}@${host}`;
    }
    return `ssh ${username}@${host} -p ${port}`;
}

/**
 * Copy SSH command to clipboard
 * @param username SSH username
 * @param host Server hostname or IP address
 * @param port SSH port
 * @returns Promise<string> - The SSH command that was copied
 */
export async function copySSHCommand(username: string, host: string, port: number = 22): Promise<string> {
    const command = generateSSHCommand(username, host, port);
    await copyToClipboard(command);
    return command;
}
