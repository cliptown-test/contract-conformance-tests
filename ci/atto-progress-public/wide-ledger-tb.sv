// Directed full-width conservation test for the public ledger RTL.
// No CPU scheduler or allocator qualification.
module wide_ledger_tb;
 reg clk=0,rst=0;
 reg [1:0] op=0,select_mask=0;
 reg [63:0] amount0=0,amount1=0;
 reg slot_in=0;
 reg [2:0] generation_in=0;
 wire accepted,slot_out;
 wire [2:0] generation_out;
 wire [63:0] used0,used1;
 localparam [63:0] MAX=64'hffffffffffffffff;
 localparam [63:0] HALF=64'h8000000000000000;
 atto_multi_pool_ledger #(.W(64),.G(3),.CAP0(MAX),.CAP1(MAX)) dut(.*);
 integer checks=0;
 task tick;
 begin
  #1;clk=1;#1;clk=0;#1;
 end
 endtask
 task check(input ok,input [63:0] u0,input [63:0] u1);
 begin
  checks=checks+1;
  if(accepted!==ok||used0!==u0||used1!==u1)
   $fatal(1,"WIDE_LEDGER_MISMATCH check=%0d accepted=%b used=%h,%h",checks,accepted,used0,used1);
 end
 endtask
 task reserve(input [1:0] mask,input [63:0] a,b);
 begin
  op=1;select_mask=mask;amount0=a;amount1=b;tick;
 end
 endtask
 task release_slot(input s,input [2:0] g);
 begin
  op=2;slot_in=s;generation_in=g;tick;
 end
 endtask
 initial begin
  rst=1;tick;rst=0;check(0,0,0);
  reserve(3,HALF,MAX-1);check(1,HALF,MAX-1);
  if(slot_out!==0||generation_out!==1)$fatal(1,"first receipt");
  reserve(3,HALF,1);check(0,HALF,MAX-1);
  reserve(3,MAX-HALF,2);check(0,HALF,MAX-1);
  reserve(3,MAX-HALF,1);check(1,MAX,MAX);
  if(slot_out!==1||generation_out!==1)$fatal(1,"second receipt");
  reserve(3,0,0);check(0,MAX,MAX);
  release_slot(0,2);check(0,MAX,MAX);
  release_slot(0,1);check(1,MAX-HALF,1);
  release_slot(0,1);check(0,MAX-HALF,1);
  reserve(1,HALF,MAX);check(1,MAX,1);
  if(slot_out!==0||generation_out!==2)$fatal(1,"generation reuse");
  release_slot(0,1);check(0,MAX,1);
  release_slot(1,1);check(1,HALF,0);
  release_slot(0,2);check(1,0,0);
  reserve(2,MAX,MAX);check(1,0,MAX);
  release_slot(0,3);check(1,0,0);
  if(checks!=15)$fatal(1,"coverage mismatch");
  $display("HDL_WIDE_LEDGER_PASS checks=%0d",checks);$finish;
 end
endmodule
