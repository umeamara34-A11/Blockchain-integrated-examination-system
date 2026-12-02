// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// PaperRegistry: the on-chain record of every exam paper in the vetting workflow.
// The contract itself enforces the workflow, so even the server cannot break it:
//   1) the first record of a paper must be "Submitted"
//   2) after that, exactly ONE decision (Approved or Rejected) is allowed
//   3) the decision must carry the same document hash as the submission
//   4) records can only be added, never changed or deleted
//   5) only the exam system (the contract owner) can write
contract PaperRegistry {
    uint8 public constant SUBMITTED = 1;
    uint8 public constant APPROVED = 2;
    uint8 public constant REJECTED = 3;

    struct Record {
        bytes32 docHash;   // SHA-256 of the paper PDF
        bytes32 sigHash;   // SHA-256 of the digital signature
        bytes32 keyFp;     // fingerprint of the public key that signed
        uint8 action;      // 1 Submitted, 2 Approved, 3 Rejected
        uint256 time;      // block time
        address by;        // account that wrote the record
    }

    address public owner;
    uint256 public totalRecords;
    mapping(uint256 => Record[]) private records;   // paper id => its records

    event PaperRecorded(uint256 indexed paperId, uint8 action, bytes32 docHash, uint256 index);

    constructor() {
        owner = msg.sender;
    }

    function record(uint256 paperId, bytes32 docHash, bytes32 sigHash, bytes32 keyFp, uint8 action) external {
        require(msg.sender == owner, "only the exam system can write");
        require(docHash != bytes32(0), "empty document hash");
        require(action >= SUBMITTED && action <= REJECTED, "unknown action");

        uint256 n = records[paperId].length;
        if (n == 0) {
            require(action == SUBMITTED, "first record must be Submitted");
        } else {
            require(action != SUBMITTED, "paper already submitted");
            require(n == 1, "decision already recorded");
            require(records[paperId][0].docHash == docHash, "document hash must match the submission");
        }

        records[paperId].push(Record(docHash, sigHash, keyFp, action, block.timestamp, msg.sender));
        totalRecords += 1;
        emit PaperRecorded(paperId, action, docHash, n);
    }

    function recordCount(uint256 paperId) external view returns (uint256) {
        return records[paperId].length;
    }

    function recordAt(uint256 paperId, uint256 index) external view returns (
        bytes32 docHash, bytes32 sigHash, bytes32 keyFp, uint8 action, uint256 time, address by
    ) {
        require(index < records[paperId].length, "no such record");
        Record storage r = records[paperId][index];
        return (r.docHash, r.sigHash, r.keyFp, r.action, r.time, r.by);
    }
}
