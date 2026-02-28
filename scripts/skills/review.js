#!/usr/bin/env node

/**
 * Lemon Review Skill
 * 代码审查工具
 */

const { program } = require('commander');
const chalk = require('chalk');
const ora = require('ora');
const { execSync } = require('child_process');

program
  .name('lemon-review')
  .description('自动代码审查和质量检查')
  .argument('[path]', '审查路径', 'src')
  .option('-s, --security', '安全审查')
  .option('-p, --performance', '性能检查')
  .action(async (path, options) => {
    console.log(chalk.cyan.bold('\n🍋 柠檬代码审查\n'));

    const checks = [];

    // ESLint 检查
    checks.push({
      name: 'ESLint 代码规范',
      command: `npm run lint -- ${path}`
    });

    // Prettier 检查
    checks.push({
      name: 'Prettier 格式检查',
      command: `npm run format:check`
    });

    // 安全检查
    if (options.security) {
      checks.push({
        name: '安全漏洞扫描',
        command: 'npm audit'
      });
    }

    let passed = 0;
    let failed = 0;

    for (const check of checks) {
      const spinner = ora(check.name).start();

      try {
        execSync(check.command, { stdio: 'pipe' });
        spinner.succeed(chalk.green(`✓ ${check.name}`));
        passed++;
      } catch (error) {
        spinner.fail(chalk.red(`✗ ${check.name}`));
        failed++;
        console.log(chalk.gray(error.stdout?.toString() || error.message));
      }
    }

    // 总结
    console.log(chalk.cyan('\n审查总结:'));
    console.log(chalk.green(`  通过: ${passed}`));
    console.log(chalk.red(`  失败: ${failed}`));

    if (failed > 0) {
      console.log(chalk.yellow('\n建议: 运行 npm run lint:fix 自动修复部分问题'));
      process.exit(1);
    }
  });

program.parse();
