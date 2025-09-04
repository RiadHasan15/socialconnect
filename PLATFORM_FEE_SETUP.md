# Platform Fee System Setup Guide

## Quick Setup (Recommended)

### Step 1: Run the Complete Setup Script
1. Open your Supabase dashboard
2. Go to the SQL Editor
3. Copy and paste the contents of `sql/complete_platform_fee_setup.sql`
4. Click "Run" to execute the script

This will create everything you need in one go:
- ✅ Create the `platform_fee_configs` table
- ✅ Set up all indexes and triggers
- ✅ Configure Row Level Security (RLS) policies
- ✅ Create helper functions
- ✅ Insert default configuration (5% fee)
- ✅ Test the system

### Step 2: Verify Setup
After running the script, you should see:
- A success message: "Platform Fee System Setup Complete!"
- The default configuration with 5% fee
- Test results showing fee calculations work

## Manual Setup (If Needed)

If you prefer to run the setup in steps:

### Step 1: Create the Table
```sql
-- Run the main table creation script
\i sql/create_platform_fee_configs.sql
```

### Step 2: Initialize Default Configuration
```sql
-- Run the setup script
\i sql/setup_platform_fee_system.sql
```

## Troubleshooting

### Error: "relation does not exist"
- Make sure you run the complete setup script first
- The table needs to be created before you can insert data

### Error: "permission denied"
- Make sure you're using the service role key or an admin account
- Check that RLS policies are set up correctly

### Error: "constraint violation"
- The setup script includes `ON CONFLICT DO NOTHING` to prevent duplicate entries
- If you get constraint errors, the system might already be set up

## Testing the System

After setup, you can test the system:

### 1. Check Current Configuration
```sql
SELECT * FROM current_platform_fee;
```

### 2. Test Fee Calculation
```sql
SELECT * FROM calculate_platform_fee(100.00);
-- Should return: £100 → £5.00 fee → £95.00 net
```

### 3. View All Configurations
```sql
SELECT * FROM platform_fee_configs ORDER BY effective_date DESC;
```

## Using the Admin Dashboard

Once the database is set up:
1. Go to your admin dashboard
2. Navigate to System Settings
3. You'll see the Platform Fee Management section
4. You can now change fees, see previews, and view impact analysis

## Default Configuration

The system starts with:
- **Fee Percentage**: 5%
- **Minimum Fee**: £0.00
- **Maximum Fee**: £1000.00
- **Status**: Active

You can change these values through the admin dashboard or directly in the database.

## Next Steps

After setup:
1. ✅ Test the fee calculation functions
2. ✅ Verify the admin dashboard works
3. ✅ Try changing the platform fee
4. ✅ Test with different transaction amounts
5. ✅ Check the fee history and impact analysis

The platform fee system is now ready for production use! 🎉
