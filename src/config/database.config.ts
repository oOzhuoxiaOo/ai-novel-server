import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'novel',
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  synchronize: process.env.NODE_ENV !== 'production', // 生产环境不要开启
  logging: true, // 开启 SQL 日志
};

// 打印数据库配置信息
console.log('🔍 数据库配置信息:');
console.log(`主机: ${process.env.DB_HOST || 'localhost'}`);
console.log(`端口: ${process.env.DB_PORT || '5432'}`);
console.log(`用户名: ${process.env.DB_USERNAME || 'postgres'}`);
console.log(`数据库: ${process.env.DB_NAME || 'novel'}`);
console.log(`同步模式: ${process.env.NODE_ENV !== 'production'}`);
console.log(`SQL 日志: true`);
