// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/**
 * @title LoanAuditRegistry
 * @notice Tamper-evident audit record of UdyamFlow loan applications and lender decisions.
 *         It records commitments (salted hashes) and amounts only. It does NOT hold, move or
 *         disburse any funds, and it stores no personal data.
 *
 * Authorization model:
 *  - The owner manages a list of relayer addresses (the UdyamFlow backend's signing wallets).
 *  - Only relayers can register applications and record decisions.
 *  - Individual lenders do not sign transactions. The backend authenticates the lender's
 *    account and role before relaying, and the decision stores a hash of the lender's internal
 *    id (`lenderIdentityHash`). The contract verifies the relayer; the backend verifies the lender.
 *
 * Amounts are integers in paise (1 rupee = 100 paise). They are public on-chain.
 */
contract LoanAuditRegistry {
    uint8 public constant DECISION_NONE = 0;
    uint8 public constant DECISION_APPROVED = 1;
    uint8 public constant DECISION_REJECTED = 2;

    struct Application {
        bytes32 applicationHash;
        uint256 requestedAmount;
        uint64 registeredAt;
        address registeredBy;
    }

    struct DecisionRecord {
        uint8 decision;
        uint256 approvedAmount;
        bytes32 decisionHash;
        bytes32 lenderIdentityHash;
        uint64 decidedAt;
        address recordedBy;
    }

    address public owner;
    mapping(address => bool) public isRelayer;

    mapping(bytes32 => Application) private _applications;
    mapping(bytes32 => DecisionRecord) private _decisions;

    // ---------------------------------------------------------------- errors
    error NotOwner(address caller);
    error NotAuthorizedRelayer(address caller);
    error ZeroAddress();
    error EmptyLoanReference();
    error EmptyApplicationHash();
    error ZeroRequestedAmount();
    error ApplicationAlreadyRegistered(bytes32 loanReference);
    error ApplicationNotFound(bytes32 loanReference);
    error DecisionAlreadyRecorded(bytes32 loanReference);
    error InvalidDecision(uint8 decision);
    error EmptyDecisionHash();
    error EmptyLenderIdentityHash();
    error ZeroApprovedAmount();
    error ApprovedAmountExceedsRequested(uint256 approvedAmount, uint256 requestedAmount);
    error RejectionMustHaveZeroAmount(uint256 approvedAmount);

    // ---------------------------------------------------------------- events
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event RelayerAuthorizationChanged(address indexed relayer, bool authorized, address indexed changedBy);
    event LoanAnchored(
        bytes32 indexed loanReference,
        bytes32 applicationHash,
        uint256 requestedAmount,
        uint256 timestamp,
        address indexed relayer
    );
    event DecisionRecorded(
        bytes32 indexed loanReference,
        uint8 decision,
        uint256 approvedAmount,
        bytes32 decisionHash,
        bytes32 lenderIdentityHash,
        uint256 timestamp,
        address indexed relayer
    );

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner(msg.sender);
        _;
    }

    modifier onlyRelayer() {
        if (!isRelayer[msg.sender]) revert NotAuthorizedRelayer(msg.sender);
        _;
    }

    constructor(address initialOwner) {
        if (initialOwner == address(0)) revert ZeroAddress();
        owner = initialOwner;
        emit OwnershipTransferred(address(0), initialOwner);
    }

    // ---------------------------------------------------------------- administration
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function setRelayer(address relayer, bool authorized) external onlyOwner {
        if (relayer == address(0)) revert ZeroAddress();
        isRelayer[relayer] = authorized;
        emit RelayerAuthorizationChanged(relayer, authorized, msg.sender);
    }

    // ---------------------------------------------------------------- writes
    /**
     * @param loanReference   keccak256 of the backend's internal loan id (no raw id on-chain).
     * @param applicationHash salted keccak256 commitment to the application snapshot.
     * @param requestedAmount requested amount in paise.
     */
    function registerApplication(bytes32 loanReference, bytes32 applicationHash, uint256 requestedAmount)
        external
        onlyRelayer
    {
        if (loanReference == bytes32(0)) revert EmptyLoanReference();
        if (applicationHash == bytes32(0)) revert EmptyApplicationHash();
        if (requestedAmount == 0) revert ZeroRequestedAmount();
        if (_applications[loanReference].registeredAt != 0) revert ApplicationAlreadyRegistered(loanReference);

        _applications[loanReference] = Application({
            applicationHash: applicationHash,
            requestedAmount: requestedAmount,
            registeredAt: uint64(block.timestamp),
            registeredBy: msg.sender
        });
        emit LoanAnchored(loanReference, applicationHash, requestedAmount, block.timestamp, msg.sender);
    }

    /**
     * @param decision       1 = APPROVED, 2 = REJECTED.
     * @param approvedAmount paise; > 0 and <= requestedAmount when approving, exactly 0 when rejecting.
     */
    function recordDecision(
        bytes32 loanReference,
        uint8 decision,
        uint256 approvedAmount,
        bytes32 decisionHash,
        bytes32 lenderIdentityHash
    ) external onlyRelayer {
        Application storage app = _applications[loanReference];
        if (app.registeredAt == 0) revert ApplicationNotFound(loanReference);
        if (_decisions[loanReference].decision != DECISION_NONE) revert DecisionAlreadyRecorded(loanReference);
        if (decisionHash == bytes32(0)) revert EmptyDecisionHash();
        if (lenderIdentityHash == bytes32(0)) revert EmptyLenderIdentityHash();

        if (decision == DECISION_APPROVED) {
            if (approvedAmount == 0) revert ZeroApprovedAmount();
            if (approvedAmount > app.requestedAmount) {
                revert ApprovedAmountExceedsRequested(approvedAmount, app.requestedAmount);
            }
        } else if (decision == DECISION_REJECTED) {
            if (approvedAmount != 0) revert RejectionMustHaveZeroAmount(approvedAmount);
        } else {
            revert InvalidDecision(decision);
        }

        _decisions[loanReference] = DecisionRecord({
            decision: decision,
            approvedAmount: approvedAmount,
            decisionHash: decisionHash,
            lenderIdentityHash: lenderIdentityHash,
            decidedAt: uint64(block.timestamp),
            recordedBy: msg.sender
        });
        emit DecisionRecorded(
            loanReference, decision, approvedAmount, decisionHash, lenderIdentityHash, block.timestamp, msg.sender
        );
    }

    // ---------------------------------------------------------------- reads
    function applicationExists(bytes32 loanReference) external view returns (bool) {
        return _applications[loanReference].registeredAt != 0;
    }

    function getApplication(bytes32 loanReference)
        external
        view
        returns (bool exists, bytes32 applicationHash, uint256 requestedAmount, uint256 registeredAt, address registeredBy)
    {
        Application storage a = _applications[loanReference];
        return (a.registeredAt != 0, a.applicationHash, a.requestedAmount, a.registeredAt, a.registeredBy);
    }

    function getDecision(bytes32 loanReference)
        external
        view
        returns (
            uint8 decision,
            uint256 approvedAmount,
            bytes32 decisionHash,
            bytes32 lenderIdentityHash,
            uint256 decidedAt,
            address recordedBy
        )
    {
        DecisionRecord storage d = _decisions[loanReference];
        return (d.decision, d.approvedAmount, d.decisionHash, d.lenderIdentityHash, d.decidedAt, d.recordedBy);
    }

    function decisionStatus(bytes32 loanReference) external view returns (uint8) {
        return _decisions[loanReference].decision;
    }
}
