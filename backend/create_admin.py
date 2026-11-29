"""CLI utility to create an admin user or promote an existing user to admin.

Usage examples:
    python create_admin.py --email admin@kaamdo.com --password admin123 --name "Super Admin"
    python create_admin.py --promote rahul@test.com
"""

import sys
import argparse
from models.database import init_db
from models.user import get_user_by_email, create_user, update_user_role


def main():
    parser = argparse.ArgumentParser(description="Create or promote KaamDo admin accounts.")
    parser.add_argument("--email", help="Admin email address")
    parser.add_argument("--password", help="Admin account password")
    parser.add_argument("--name", default="Administrator", help="Admin full name")
    parser.add_argument("--promote", help="Email of an existing user to promote to admin")

    args = parser.parse_args()

    # Ensure tables exist
    init_db()

    if args.promote:
        user = get_user_by_email(args.promote.strip())
        if not user:
            print(f"[-] Error: User with email '{args.promote}' not found.")
            sys.exit(1)
        update_user_role(user['id'], 'admin')
        print(f"[+] Successfully promoted '{user['name']}' ({user['email']}) to 'admin'!")
        return

    if not args.email or not args.password:
        print("[-] Error: Both --email and --password are required to create a new admin.")
        print("    Example: python create_admin.py --email admin@kaamdo.com --password password123 --name 'Admin'")
        sys.exit(1)

    email = args.email.strip().lower()
    existing = get_user_by_email(email)
    if existing:
        if existing['role'] == 'admin':
            print(f"[*] Account '{email}' already exists and is an admin.")
        else:
            update_user_role(existing['id'], 'admin')
            print(f"[+] Updated existing account '{email}' to 'admin'.")
        return

    admin_id = create_user(
        name=args.name.strip(),
        email=email,
        password=args.password,
        role='admin'
    )
    print(f"[+] Admin account created successfully! ID: {admin_id}, Email: {email}, Role: admin")


if __name__ == "__main__":
    main()
