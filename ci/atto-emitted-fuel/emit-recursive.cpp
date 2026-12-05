#include "atto/closed_recursive_stage.hpp"
#include <iostream>
#include <string>
using namespace atto::forge::recursive;
int main(int argc,char** argv){
 if(argc!=3)return 2;
 const auto n=std::stoll(argv[1]); const auto fuel=std::stoull(argv[2]);
 const Stage count{{{Op::arg},{Op::literal,0,0,1},{Op::sub,0,1},{Op::self,2},{Op::literal,0,0,42}},0,{{0,4},{std::nullopt,3}}};
 auto out=emit(count,n,fuel);
 if(!out)return 3;
 std::cout<<*out;
}
