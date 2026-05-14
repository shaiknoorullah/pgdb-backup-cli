import chai, { expect } from "chai";
import { ImportMock, MockManager } from 'ts-mock-imports';
import * as moduleToMock from '../commands/backup';
import * as oraModule from 'ora';
import * as execaModule from 'execa';
import * as cliProgress from 'cli-progress';
import * as loggerModule from '../utils/logger';
import * as sinon from 'sinon'
import sinonChai from "sinon-chai";
chai.use(sinonChai);

describe("backupContainer", () => {
  let execaMock: sinon.SinonStub;
  let oraMockManager: MockManager<oraModule.Ora>;
  let progressBarMock: MockManager<cliProgress.SingleBar>;
  let logMock: sinon.SinonStub;
  let backupContainer: () => Promise<void>;

  beforeEach(() => {
    execaMock = ImportMock.mockFunction(execaModule, 'execa');
    
    oraMockManager = ImportMock.mockClass(oraModule);
    progressBarMock = ImportMock.mockClass(cliProgress, 'SingleBar');
    logMock = ImportMock.mockFunction(loggerModule, 'log');

    backupContainer = moduleToMock.backupContainer;
  });

  afterEach(() => {
    ImportMock.restore();
  });

  it("should successfully backup a Docker container", async () => {
    execaMock.resolves({ stdout: "1G" });

    await backupContainer();

    expect(oraMockManager.getMockInstance().start).to.have.been.calledOnce;
    expect(progressBarMock.getMockInstance().start).to.have.been.calledOnceWith(3, 0)
    expect(progressBarMock.getMockInstance().update).to.have.been.calledThrice;
    expect(progressBarMock.getMockInstance().stop).to.have.been.calledOnce;
    expect(oraMockManager.getMockInstance().succeed).to.have.been.calledOnceWith('Docker container backed up successfully.');
    expect(logMock).to.have.been.calledWith('Backup created:', 'postgres_backup:latest')
  });

  it("should handle errors during the backup process", async () => {
    execaMock.rejects(new Error("Docker command failed"));

    try {
      await backupContainer();
      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error).to.be.instanceOf(Error);
      expect(error).to.have.property("message","Docker command failed");
      expect(progressBarMock.getMockInstance().stop).to.have.been.calledOnce
      expect(oraMockManager.getMockInstance().fail).to.have.been.calledOnceWith('Failed to backup Docker container.')
      expect(logMock.calledWith('Error:', sinon.match.instanceOf(Error))).to.be.true;
    }
  });
});
