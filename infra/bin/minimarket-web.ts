#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { MiniMarketWebStack } from '../lib/minimarket-web-stack';

const app = new cdk.App();

new MiniMarketWebStack(app, 'MiniMarketWebStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  description: 'Infraestructura de costo controlado para MiniMarketWeb',
});
