# Q31 arithmetic proof matrix

The mirrored SMT-LIB inputs are pinned to immutable public compiler PR heads by
`formal/q31/manifest.json`. CI checks Git blob identities before running Z3,
then compares source and mirror transcripts against expected SAT/UNSAT results.

Coverage:
- Q31 finish rounding, saturation and quantization ordering.
- Two-operand machine-width merge carry and canonical remainder.
- Signed-64 intermediate and count bounds.
- Three-way associative merge in the bounded mathematical model.
- Signed 128-bit product representability in i64 across LLVM and Wasm.
- Shared signed-64 intermediate proof parity across Cranelift and Rust.

The arithmetic proofs are reference-model obligations. They do not establish
compiler lowering refinement, host ABI correctness or concurrent runtime
behavior. The signed-high-limb mutation check intentionally replaces sign
extension with a zero-high-limb predicate and requires the corresponding
counterexample query to become SAT.
