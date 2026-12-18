import { expect } from 'chai';
import { ethers } from 'hardhat';
import { loadFixture, time } from '@nomicfoundation/hardhat-toolbox/network-helpers';
import { anyValue } from '@nomicfoundation/hardhat-chai-matchers/withArgs';

const APPROVED = 1;
const REJECTED = 2;
const ref = (id: string) => ethers.keccak256(ethers.toUtf8Bytes(`loan:${id}`));
const h = (s: string) => ethers.keccak256(ethers.toUtf8Bytes(s));
const PAISE = (rupees: bigint) => rupees * 100n;
const REQUESTED = PAISE(100_000n);

async function deployFixture() {
  const [owner, relayer, stranger, otherRelayer] = await ethers.getSigners();
  const registry = await ethers.deployContract('LoanAuditRegistry', [owner.address]);
  await registry.waitForDeployment();
  await registry.connect(owner).setRelayer(relayer.address, true);
  return { registry, owner, relayer, stranger, otherRelayer };
}

async function registeredFixture() {
  const f = await deployFixture();
  await f.registry.connect(f.relayer).registerApplication(ref('A'), h('app-A'), REQUESTED);
  return f;
}

describe('LoanAuditRegistry', () => {
  describe('deployment and access control', () => {
    it('sets the owner and rejects a zero owner', async () => {
      const { registry, owner } = await loadFixture(deployFixture);
      expect(await registry.owner()).to.equal(owner.address);
      const Factory = await ethers.getContractFactory('LoanAuditRegistry');
      await expect(Factory.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(registry, 'ZeroAddress');
    });

    it('1. owner can authorize and remove a relayer (events)', async () => {
      const { registry, owner, otherRelayer } = await loadFixture(deployFixture);
      await expect(registry.connect(owner).setRelayer(otherRelayer.address, true))
        .to.emit(registry, 'RelayerAuthorizationChanged')
        .withArgs(otherRelayer.address, true, owner.address);
      expect(await registry.isRelayer(otherRelayer.address)).to.equal(true);
      await expect(registry.connect(owner).setRelayer(otherRelayer.address, false))
        .to.emit(registry, 'RelayerAuthorizationChanged')
        .withArgs(otherRelayer.address, false, owner.address);
      expect(await registry.isRelayer(otherRelayer.address)).to.equal(false);
      // A removed relayer can no longer write.
      await expect(
        registry.connect(otherRelayer).registerApplication(ref('X'), h('x'), REQUESTED),
      ).to.be.revertedWithCustomError(registry, 'NotAuthorizedRelayer');
    });

    it('2. non-owner cannot authorize relayers or transfer ownership', async () => {
      const { registry, relayer, stranger } = await loadFixture(deployFixture);
      await expect(registry.connect(stranger).setRelayer(stranger.address, true))
        .to.be.revertedWithCustomError(registry, 'NotOwner')
        .withArgs(stranger.address);
      // A relayer is not an owner either.
      await expect(registry.connect(relayer).setRelayer(stranger.address, true)).to.be.revertedWithCustomError(registry, 'NotOwner');
      await expect(registry.connect(stranger).transferOwnership(stranger.address)).to.be.revertedWithCustomError(registry, 'NotOwner');
      await expect(registry.setRelayer(ethers.ZeroAddress, true)).to.be.revertedWithCustomError(registry, 'ZeroAddress');
    });

    it('owner can transfer ownership', async () => {
      const { registry, owner, stranger } = await loadFixture(deployFixture);
      await expect(registry.transferOwnership(stranger.address))
        .to.emit(registry, 'OwnershipTransferred')
        .withArgs(owner.address, stranger.address);
      await expect(registry.setRelayer(stranger.address, true)).to.be.revertedWithCustomError(registry, 'NotOwner');
      await registry.connect(stranger).setRelayer(stranger.address, true);
    });
  });

  describe('registerApplication', () => {
    it('3. authorized relayer registers an application and emits LoanAnchored', async () => {
      const { registry, relayer } = await loadFixture(deployFixture);
      const tx = registry.connect(relayer).registerApplication(ref('A'), h('app-A'), REQUESTED);
      await expect(tx)
        .to.emit(registry, 'LoanAnchored')
        .withArgs(ref('A'), h('app-A'), REQUESTED, anyValue, relayer.address);
      expect(await registry.applicationExists(ref('A'))).to.equal(true);
    });

    it('4. unauthorized account cannot register (owner included)', async () => {
      const { registry, owner, stranger } = await loadFixture(deployFixture);
      await expect(registry.connect(stranger).registerApplication(ref('A'), h('a'), REQUESTED))
        .to.be.revertedWithCustomError(registry, 'NotAuthorizedRelayer')
        .withArgs(stranger.address);
      await expect(registry.connect(owner).registerApplication(ref('A'), h('a'), REQUESTED)).to.be.revertedWithCustomError(
        registry,
        'NotAuthorizedRelayer',
      );
    });

    it('5. duplicate loan reference is rejected and the original is unchanged', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      await expect(registry.connect(relayer).registerApplication(ref('A'), h('other'), PAISE(5n)))
        .to.be.revertedWithCustomError(registry, 'ApplicationAlreadyRegistered')
        .withArgs(ref('A'));
      const app = await registry.getApplication(ref('A'));
      expect(app.applicationHash).to.equal(h('app-A'));
      expect(app.requestedAmount).to.equal(REQUESTED);
    });

    it('6. zero application hash and zero loan reference are rejected', async () => {
      const { registry, relayer } = await loadFixture(deployFixture);
      await expect(registry.connect(relayer).registerApplication(ref('A'), ethers.ZeroHash, REQUESTED)).to.be.revertedWithCustomError(
        registry,
        'EmptyApplicationHash',
      );
      await expect(registry.connect(relayer).registerApplication(ethers.ZeroHash, h('a'), REQUESTED)).to.be.revertedWithCustomError(
        registry,
        'EmptyLoanReference',
      );
    });

    it('7. zero requested amount is rejected', async () => {
      const { registry, relayer } = await loadFixture(deployFixture);
      await expect(registry.connect(relayer).registerApplication(ref('A'), h('a'), 0)).to.be.revertedWithCustomError(
        registry,
        'ZeroRequestedAmount',
      );
    });
  });

  describe('recordDecision', () => {
    it('8-9. authorized relayer records a full approval', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      await expect(registry.connect(relayer).recordDecision(ref('A'), APPROVED, REQUESTED, h('dec'), h('lender-1')))
        .to.emit(registry, 'DecisionRecorded')
        .withArgs(ref('A'), APPROVED, REQUESTED, h('dec'), h('lender-1'), anyValue, relayer.address);
      const d = await registry.getDecision(ref('A'));
      expect(d.decision).to.equal(APPROVED);
      expect(d.approvedAmount).to.equal(REQUESTED);
    });

    it('10. reduced approval works', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      await registry.connect(relayer).recordDecision(ref('A'), APPROVED, PAISE(75_000n), h('dec'), h('lender-1'));
      expect((await registry.getDecision(ref('A'))).approvedAmount).to.equal(PAISE(75_000n));
    });

    it('11. approval greater than requested is rejected (by 1 paisa)', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      await expect(registry.connect(relayer).recordDecision(ref('A'), APPROVED, REQUESTED + 1n, h('dec'), h('l')))
        .to.be.revertedWithCustomError(registry, 'ApprovedAmountExceedsRequested')
        .withArgs(REQUESTED + 1n, REQUESTED);
    });

    it('12. zero approval amount is rejected', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      await expect(registry.connect(relayer).recordDecision(ref('A'), APPROVED, 0, h('dec'), h('l'))).to.be.revertedWithCustomError(
        registry,
        'ZeroApprovedAmount',
      );
    });

    it('13. authorized relayer records a rejection', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      await expect(registry.connect(relayer).recordDecision(ref('A'), REJECTED, 0, h('dec'), h('lender-1')))
        .to.emit(registry, 'DecisionRecorded')
        .withArgs(ref('A'), REJECTED, 0, h('dec'), h('lender-1'), anyValue, relayer.address);
      expect(await registry.decisionStatus(ref('A'))).to.equal(REJECTED);
    });

    it('14. rejection with a nonzero amount is rejected', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      await expect(registry.connect(relayer).recordDecision(ref('A'), REJECTED, 1, h('dec'), h('l')))
        .to.be.revertedWithCustomError(registry, 'RejectionMustHaveZeroAmount')
        .withArgs(1);
    });

    it('15. unauthorized account cannot decide', async () => {
      const { registry, stranger, owner } = await loadFixture(registeredFixture);
      for (const signer of [stranger, owner]) {
        await expect(registry.connect(signer).recordDecision(ref('A'), REJECTED, 0, h('dec'), h('l'))).to.be.revertedWithCustomError(
          registry,
          'NotAuthorizedRelayer',
        );
      }
    });

    it('16. a second decision is rejected and the first is unchanged', async () => {
      const { registry, relayer, owner, otherRelayer } = await loadFixture(registeredFixture);
      await registry.connect(relayer).recordDecision(ref('A'), APPROVED, PAISE(50_000n), h('dec-1'), h('lender-1'));
      await registry.connect(owner).setRelayer(otherRelayer.address, true);
      for (const [signer, decision, amount] of [
        [relayer, REJECTED, 0n],
        [relayer, APPROVED, REQUESTED],
        [otherRelayer, APPROVED, PAISE(1n)],
      ] as const) {
        await expect(registry.connect(signer).recordDecision(ref('A'), decision, amount, h('dec-2'), h('lender-2')))
          .to.be.revertedWithCustomError(registry, 'DecisionAlreadyRecorded')
          .withArgs(ref('A'));
      }
      const d = await registry.getDecision(ref('A'));
      expect([d.decision, d.approvedAmount, d.decisionHash, d.lenderIdentityHash]).to.deep.equal([
        BigInt(APPROVED),
        PAISE(50_000n),
        h('dec-1'),
        h('lender-1'),
      ]);
    });

    it('17. a decision without an application is rejected', async () => {
      const { registry, relayer } = await loadFixture(deployFixture);
      await expect(registry.connect(relayer).recordDecision(ref('missing'), REJECTED, 0, h('dec'), h('l')))
        .to.be.revertedWithCustomError(registry, 'ApplicationNotFound')
        .withArgs(ref('missing'));
    });

    it('rejects invalid decision codes and empty hashes', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      for (const code of [0, 3, 255]) {
        await expect(registry.connect(relayer).recordDecision(ref('A'), code, 0, h('dec'), h('l')))
          .to.be.revertedWithCustomError(registry, 'InvalidDecision')
          .withArgs(code);
      }
      await expect(registry.connect(relayer).recordDecision(ref('A'), REJECTED, 0, ethers.ZeroHash, h('l'))).to.be.revertedWithCustomError(
        registry,
        'EmptyDecisionHash',
      );
      await expect(registry.connect(relayer).recordDecision(ref('A'), REJECTED, 0, h('dec'), ethers.ZeroHash)).to.be.revertedWithCustomError(
        registry,
        'EmptyLenderIdentityHash',
      );
    });
  });

  describe('events, timestamps and reads', () => {
    it('18-19. events carry the block timestamp, which is stored', async () => {
      const { registry, relayer } = await loadFixture(deployFixture);
      const t1 = (await time.latest()) + 100;
      await time.setNextBlockTimestamp(t1);
      await expect(registry.connect(relayer).registerApplication(ref('T'), h('app'), REQUESTED))
        .to.emit(registry, 'LoanAnchored')
        .withArgs(ref('T'), h('app'), REQUESTED, t1, relayer.address);
      const t2 = t1 + 3600;
      await time.setNextBlockTimestamp(t2);
      await expect(registry.connect(relayer).recordDecision(ref('T'), APPROVED, PAISE(1n), h('dec'), h('l')))
        .to.emit(registry, 'DecisionRecorded')
        .withArgs(ref('T'), APPROVED, PAISE(1n), h('dec'), h('l'), t2, relayer.address);
      expect((await registry.getApplication(ref('T'))).registeredAt).to.equal(t1);
      expect((await registry.getDecision(ref('T'))).decidedAt).to.equal(t2);
    });

    it('20. read functions return the stored state, and defaults for unknown loans', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      const app = await registry.getApplication(ref('A'));
      expect(app.exists).to.equal(true);
      expect(app.applicationHash).to.equal(h('app-A'));
      expect(app.requestedAmount).to.equal(REQUESTED);
      expect(app.registeredBy).to.equal(relayer.address);
      expect(app.registeredAt).to.be.greaterThan(0n);
      expect(await registry.decisionStatus(ref('A'))).to.equal(0);

      const none = await registry.getApplication(ref('nope'));
      expect([none.exists, none.applicationHash, none.requestedAmount, none.registeredAt]).to.deep.equal([false, ethers.ZeroHash, 0n, 0n]);
      expect(await registry.applicationExists(ref('nope'))).to.equal(false);
      const d = await registry.getDecision(ref('nope'));
      expect([d.decision, d.approvedAmount, d.decisionHash, d.lenderIdentityHash, d.decidedAt]).to.deep.equal([
        0n,
        0n,
        ethers.ZeroHash,
        ethers.ZeroHash,
        0n,
      ]);
    });

    it('independent loans do not interfere', async () => {
      const { registry, relayer } = await loadFixture(registeredFixture);
      await registry.connect(relayer).registerApplication(ref('B'), h('app-B'), PAISE(20_000n));
      await registry.connect(relayer).recordDecision(ref('B'), REJECTED, 0, h('dec-B'), h('l'));
      expect(await registry.decisionStatus(ref('A'))).to.equal(0);
      expect(await registry.decisionStatus(ref('B'))).to.equal(REJECTED);
    });

    it('the backend ABI file matches the compiled contract', async () => {
      const { readFileSync } = await import('node:fs');
      const artifact = JSON.parse(readFileSync(`${__dirname}/../artifacts/contracts/LoanAuditRegistry.sol/LoanAuditRegistry.json`, 'utf8'));
      const backendAbi = JSON.parse(
        readFileSync(`${__dirname}/../../api/src/integrations/blockchain/LoanAuditRegistry.abi.json`, 'utf8'),
      );
      expect(backendAbi).to.deep.equal(artifact.abi);
    });
  });
});
