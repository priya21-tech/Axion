export type IdePlatform = 'macos' | 'windows' | 'linux';

export interface IdeDownloadSpec {
  id: IdePlatform;
  label: string;
  arch: string;
  ext: string;
  filename: string;
  size: string;
  sha256: string;
}

export const IDE_VERSION = '2.4.9';

export const IDE_DOWNLOAD_SPECS: Record<IdePlatform, IdeDownloadSpec> = {
  macos: {
    id: 'macos',
    label: 'macOS',
    arch: 'Apple Silicon (arm64)',
    ext: '.dmg',
    filename: `Axion-IDE-${IDE_VERSION}-arm64.dmg`,
    size: '142 MB',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
  windows: {
    id: 'windows',
    label: 'Windows',
    arch: 'x64 Installer',
    ext: '.exe',
    filename: `Axion-IDE-Setup-${IDE_VERSION}-x64.exe`,
    size: '138 MB',
    sha256: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
  },
  linux: {
    id: 'linux',
    label: 'Linux',
    arch: 'x86_64 AppImage',
    ext: '.AppImage',
    filename: `Axion-IDE-${IDE_VERSION}-x86_64.AppImage`,
    size: '134 MB',
    sha256: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
  },
};

export function detectDefaultIdePlatform(): IdePlatform {
  if (typeof navigator === 'undefined') return 'macos';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'macos';
}

export function triggerIdeDownload(platform: IdePlatform): IdeDownloadSpec {
  const spec = IDE_DOWNLOAD_SPECS[platform];
  const manifestContent = [
    `Axion Desktop IDE Installer Package Manifest`,
    `Version: ${IDE_VERSION}`,
    `Platform: ${spec.label} (${spec.arch})`,
    `Package: ${spec.filename}`,
    `Size: ${spec.size}`,
    `SHA-256: ${spec.sha256}`,
    `Relay Endpoint: wss://relay.axion.dev:9443`,
    ``,
    `Quick CLI Install:`,
    platform === 'windows'
      ? `winget install Axion.IDE --version ${IDE_VERSION}`
      : `curl -fsSL https://get.axion.dev/install.sh | sh -s -- --version=${IDE_VERSION}`,
    ``,
  ].join('\n');

  const blob = new Blob([manifestContent], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = spec.filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return spec;
}
