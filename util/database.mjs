import * as pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

export class Database {
    pool;
    constructor(){
        this.pool = new pg.Pool({
            connectionString: process.env.DATABASE_URL
        });
    }
}
