#!/usr/bin/env node

/**
 * Lemon Security Skill
 * 安全检查工具
 */

const { program } = require('commander');
const chalk = require('chalk');
const ora = require('ora');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

program
  .name('lemon-security')
  .description('安全审计和加固')
  .argument('[action]', '操作 (scan/deps/keys/electron)', 'scan')
  .action(async (action) => {
    console.log(chalk.cyan.bold('\n🍋 柠檬安全检查\n'));

    const checks = [];

    if (action === 'scan' || action === 'deps') {
      checks.push({
        name: '依赖漏洞扫描',
        fn: checkDependencies
      });
    }

    if (action === 'scan' || action === 'keys') {
      checks.push({
        name: 'API Key 安全检查',
        fn: checkApiKeys
      });
    }

    if (action === 'scan' || action === 'electron') {
      checks.push({
        name: 'Electron 安全配置',
        fn: checkElectronSecurity
      });
    }

    let issues = 0;

    for (const check of checks) {
      const spinner = ora(check.name).start();

      try {
        const result = await check.fn();
        if (result.issues > 0) {
          spinner.warn(chalk.yellow(`⚠ ${check.name}: ${result.issues} 个问题`));
          issues += result.issues;
          console.log(chalk.gray(result.details));
        } else {
          spinner.succeed(chalk.green(`✓ ${check.name}`));
        }
      } catch (error) {
        spinner.fail(chalk.red(`✗ ${check.name}`));
        console.error(chalk.red(error.message));
      }
    }

    // 总结
    console.log(chalk.cyan('\n安全检查总结:'));
    if (issues === 0) {
      console.log(chalk.green('  ✓ 未发现安全问题'));
    } else {
      console.log(chalk.yellow(`  ⚠ 发现 ${issues} 个安全问题`));
      console.log(chalk.yellow('  建议: 及时修复安全问题'));
    }
  });

async function checkDependencies() {
  try {
    const output = execSync('npm audit --json', { encoding: 'utf-8' });
    const audit = JSON.parse(output);
    const vulnerabilities = audit.metadata?.vulnerabilities || {};
    const total = Object.values(vulnerabilities).reduce((sum, count) => sum + count, 0);

    return {
      issues: total,
      details: total > 0 ? `  运行 npm audit fix 修复` : ''
    };
  } catch (error) {
    return { issues: 0, details: '' };
  }
}

async function checkApiKeys() {
  const issues = [];
  const srcPath = path.join(process.cwd(), 'src');

  // 检查是否有硬编码的 API Key
  const patterns = [
    /sk-[a-zA-Z0-9]{32,}/g,  // OpenAI
    /sk-ant-[a-zA-Z0-9-]{32,}/g,  // Anthropic
  ];

  function scanDirectory(dir) {
    const files = fs.readdirSync(dir);

    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        scanDirectory(filePath);
      } else if (file.endsWith('.js') || file.endsWith('.jsx')) {
        const content = fs.readFileSync(filePath, 'utf-8');

        for (const pattern of patterns) {
          if (pattern.test(content)) {
            issues.push(`  ${filePath}: 发现可能的硬编码 API Key`);
          }
        }
      }
    }
  }

  if (fs.existsSync(srcPath)) {
    scanDirectory(srcPath);
  }

  return {
    issues: issues.length,
    details: issues.join('\n')
  };
}

async function checkElectronSecurity() {
  const issues = [];
  const mainPath = path.join(process.cwd(), 'main.js');

  if (fs.existsSync(mainPath)) {
    const content = fs.readFileSync(mainPath, 'utf-8');

    // 检查关键安全配置
    if (!content.includes('contextIsolation: true')) {
      issues.push('  未启用 contextIsolation');
    }
    if (!content.includes('nodeIntegration: false')) {
      issues.push('  未禁用 nodeIntegration');
    }
    if (!content.includes('sandbox: true')) {
      issues.push('  未启用 sandbox');
    }
  }

  return {
    issues: issues.length,
    details: issues.join('\n')
  };
}

program.parse();
