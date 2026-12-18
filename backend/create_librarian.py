
from getpass import getpass
from db import get_db_connection
from werkzeug.security import generate_password_hash


print("\n===== LibraFlows Librarian Account Setup =====")

full_name = input("Enter librarian name: ").strip()
email = input("Enter librarian email: ").strip().lower()
password = getpass("Create librarian password: ")
confirm_password = getpass("Confirm password: ")

if not full_name or not email or not password:
    print("All fields are required!")

elif len(password) < 6:
    print("Password must contain at least 6 characters!")

elif password != confirm_password:
    print("Passwords do not match!")

else:
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        password_hash = generate_password_hash(password)

        query = """
            INSERT INTO users
            (full_name, email, password_hash, role)
            VALUES (%s, %s, %s, %s)
        """

        values = (
            full_name,
            email,
            password_hash,
            'LIBRARIAN'
        )

        cursor.execute(query, values)
        connection.commit()

        print("\nLibrarian account created successfully!")

    except Exception as error:
        if connection:
            connection.rollback()

        if 'Duplicate entry' in str(error):
            print("This email is already registered.")
        else:
            print("Error:", error)

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()
