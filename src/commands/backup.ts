import ora from 'ora';
import {execa} from 'execa';
import { SingleBar, Presets } from 'cli-progress';
import {log} from '../utils/logger'

export const backupContainer = async () => {
  const spinner = ora('Starting backup process...').start();
  const progressBar = new SingleBar({
    format: 'Backup Progress |{bar}| {percentage}% || {value}/{total} Steps',
    barCompleteChar: '\u2588',
    barIncompleteChar: '\u2591',
    hideCursor: true
  }, Presets.shades_classic);

  try {
    const totalSteps = 3;
    progressBar.start(totalSteps, 0);

    // Step 1: Analyzing the size of the database
    spinner.text = 'Analyzing the size of the database...';
    await execa`docker exec postgres_container du -sh /var/lib/postgresql/data`;
    progressBar.update(1);

    // Step 2: Creating the backup
    spinner.text = 'Creating Docker container backup...';
    const { stdout } = await execa`docker commit postgres_container postgres_backup:latest`;
    progressBar.update(2);
    log('Backup created:', stdout);

    // Step 3: Verifying the backup
    spinner.text = 'Verifying the backup...';
    await execa`docker images postgres_backup:latest`;
    progressBar.update(3);

    progressBar.stop();
    spinner.succeed('Docker container backed up successfully.');
  } catch (error) {
    progressBar.stop();
    spinner.fail('Failed to backup Docker container.');
    log('Error:', error);
    throw error;
  }
};
