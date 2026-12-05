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
                        + " schedulerQuiescent=" + (scheduler == null || scheduler.actorStopPhysicallyQuiescent())
                        + (scheduler == null ? "" : scheduler.stopTaskDiagnostic());
            }
        }

'''
assert s.count(anchor)==1
p.write_text(s.replace(anchor,method+anchor))

p=Path("src/main/java/dev/oreslang/runtime/OresScheduler.java")
s=p.read_text()
anchor="    boolean actorStopPhysicallyQuiescent() {"
method='''    String stopTaskDiagnostic() {
        StringBuilder b = new StringBuilder(" TASK_GATES notifications=")
                .append(pendingTerminalNotifications.get())
                .append(" callbacks=").append(retiringPhysicalCallbacks.get())
                .append(" live=").append(tasks.size());
        for (TaskRunner<?> task : tasks) {
            b.append(" [phase=").append(task.phase.get())
                    .append(" executing=").append(task.executing.get())
                    .append(" accepted=").append(task.acceptedDispatches.get())
                    .append(" quiescence=").append(task.quiescenceState.get())
                    .append(" pending=").append(task.pendingResume.get() != null)
                    .append(" cancel=").append(task.completion.deferredCancellationCause() != null)
                    .append(" injected=").append(task.cleanupCancellationInjected.get())
                    .append(" outcome=").append(task.terminalOutcome.get() != null)
                    .append(" done=").append(task.completion.isDone()).append("]");
        }
        return b.toString();
    }

'''
assert s.count(anchor)==1
p.write_text(s.replace(anchor,method+anchor))
