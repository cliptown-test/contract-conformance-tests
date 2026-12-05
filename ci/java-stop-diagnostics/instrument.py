from pathlib import Path
p=Path("src/main/java/dev/oreslang/runtime/ActorRuntime.java")
s=p.read_text()
old='''                            + " or one of its child actors did not finalize within the stop deadline");'''
new='''                            + " or one of its child actors did not finalize within the stop deadline"
                            + cell.stopGateDiagnostic());'''
assert s.count(old)==1
s=s.replace(old,new)
anchor='''        private boolean finalized() {'''
method='''        // Diagnostic-only runner patch; no state mutation and no guest payload.
        private String stopGateDiagnostic() {
            synchronized (lifecycleLock) {
                OresScheduler scheduler = sourceScheduler;
                return " STOP_GATE_DIAGNOSTIC finalized=" + finalized
                        + " activeTurns=" + activeTurns
                        + " scheduled=" + scheduled.get()
                        + " carrierActive=" + carrierActive
                        + " schedulerClosing=" + sourceSchedulerClosing
                        + " schedulerCloseFinished=" + sourceSchedulerCloseFinished
                        + " sourceCleanupPending=" + sourceStopCleanupPending
                        + " sourceCleanupAborted=" + sourceStopCleanupAborted
                        + " sourceCleanupActive=" + sourceStopCleanupActive
                        + " operationRevocationPending=" + pendingOperationRevocationPending
                        + " stopFutureNotifications=" + pendingStopFutureNotifications
                        + " stopDrainNotifications=" + pendingStopDrainNotifications
                        + " childDispatches=" + pendingChildStopDispatches
                        + " cleanupFutures=" + pendingCleanupFutures
                        + " asyncSendAdmissions=" + activeAsyncSendAdmissions
                        + " gracefulPending=" + gracefulTeardownPending
                        + " children=" + children.size()
                        + " runningReceipts=" + continuationLedger.snapshot().running()
                        + " untrustedTasks=" + activeUntrustedSourceTaskCount
                        + " timedAdmissions=" + activeUntrustedTimedAdmissions
                        + " schedulerQuiescent=" + (scheduler == null || scheduler.actorStopPhysicallyQuiescent());
            }
        }

'''
assert s.count(anchor)==1
p.write_text(s.replace(anchor,method+anchor))
