import { $ } from 'bun';
import { getExternalPackages } from './build';

// Get target platform from command line argument or default to current platform
const platform = process.argv[2] || 'current';
const platforms: Record<string, { target?: string; extension: string; name: string }> = {
  current: { extension: '', name: `app` },
  macos: { target: 'bun-macos-x64', extension: '', name: `macos.app` },
  linux: { target: 'bun-linux-x64', extension: '', name: `linux.app` },
  windows: { target: 'bun-windows-x64', extension: '.exe', name: `windows.app.exe` },
};

const config = platforms[platform];
if (!config) {
  console.error(`Unknown platform: ${platform}`);
  console.error(`Available platforms: ${Object.keys(platforms).join(', ')}`);
  process.exit(1);
}

// Get list of packages that are not installed (should be marked as external)
// Reuse the same logic from build.ts
const externalPackages = getExternalPackages();

await $`mkdir -p exe`;

const outfile = `./exe/${config.name}${config.extension}`;

console.log(`Building executable for ${platform}...`);
if (config.target) {
  console.log(`Target: ${config.target}`);
}
console.log(`Output: ${outfile}`);
if (externalPackages.length > 0) {
  console.log(`External packages (not installed): ${externalPackages.join(', ')}`);
}

try {
  // Build command with compile flag
  // Note: --target flag for cross-compilation may require Bun 1.1+
  // Mark optional packages that aren't installed as external
  const buildArgs: string[] = ['build', '--compile', '--outfile', outfile];
  
  if (config.target) {
    buildArgs.push('--target', config.target);
  }
  
  // Add external flags for packages that aren't installed
  for (const pkg of externalPackages) {
    buildArgs.push('--external', pkg);
  }
  
  buildArgs.push('./src/main.ts');

  const proc = Bun.spawn(['bun', ...buildArgs], {
    stdout: 'inherit',
    stderr: 'inherit',
  });

  const exitCode = await proc.exited;
  
  if (exitCode !== 0) {
    throw new Error(`Build failed with exit code ${exitCode}`);
  }

  console.log(`✅ Built successfully! Executable: ${outfile}`);
  console.log(`   Run it with: ${outfile}`);
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}
