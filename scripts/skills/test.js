#!/usr/bin/env node

/**
 * Lemon Test Skill
 * 智能测试工具
 */

const { program } = require('commander');
const chalk = require('chalk');
const ora = require('ora');
const { execSync } = require('child_process');

program
  .name('lemon-test')
  .description('运行测试并生成报告')
  .argument('[scope]', '测试范围 (unit/integration/all)', 'all')
  .option('-c, --coverage', '生成覆盖率报告')
  .option('-w, --watch', '监听模式')
  .action(async (scope, options) => {
    console.log(chalk.cyan.bold('\n🍋 柠檬测试工具\n'));

    const spinner = ora('准备测试环境...').start();

    try {
      // 确定测试命令
      let command = 'npm run test';

      if (options.watch) {
        command = 'npm run test:watch';
      } else if (options.coverage) {
        command = 'npm run test:coverage';
      }

      // 根据范围调整命令
      if (scope !== 'all') {
        command += ` -- --testPathPattern=${scope}`;
      }

      spinner.text = '运行测试...';

      // 执行测试
      execSync(command, { stdio: 'inherit' });

      spinner.succeed(chalk.green('✓ 测试完成'));

      // 显示总结
      console.log(chalk.cyan('\n测试总结:'));
      console.log(chalk.gray('  范围:'), scope);
      console.log(chalk.gray('  覆盖率:'), options.coverage ? '已生成' : '未生成');

    } catch (error) {
      spinner.fail(chalk.red('✗ 测试失败'));
      console.error(chalk.red('\n错误信息:'), error.message);
      process.exit(1);
    }
  });

program.parse();
