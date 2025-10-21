import { createConfig } from "ponder";
import { erc20ABI } from "./abis/erc20ABI";

export default createConfig({
  chains: {
    mainnet: {
      id: 1,
      rpc: process.env.PONDER_RPC_URL_1,
      maxRequestsPerSecond:1,
      
    },
  },
  contracts: {
    ERC20: {
      chain: "mainnet",
      abi: erc20ABI,
      address: "0xdac17f958d2ee523a2206206994597c13d831ec7",
      startBlock: 23483435,
      endBlock:23484434, 
    },
  },
});
