
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from db import get_db_connection
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
from google import genai
import os

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

app = Flask(__name__)
CORS(app)


# 1. Home API
@app.route('/')
def home():
    return jsonify({
        "message": "Welcome to LibraFlows Backend!"
    })


# 2. Backend status API
@app.route('/api/status')
def status():
    return jsonify({
        "status": "Backend is running successfully"
    })


# 3. MySQL connection test API
@app.route('/api/db-test')
def db_test():
    try:
        connection = get_db_connection()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "MySQL connected successfully!"
        })

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500


# 4. Check database connection details and users columns
@app.route('/api/check-db')
def check_db():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                DATABASE() AS database_name,
                @@hostname AS hostname,
                @@port AS port,
                CURRENT_USER() AS mysql_user
        """)

        database_info = cursor.fetchone()

        cursor.execute("SHOW COLUMNS FROM users")
        columns = cursor.fetchall()

        return jsonify({
            "database": database_info,
            "columns": columns
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 5. Student Registration API
@app.route('/api/register', methods=['POST'])
def register():
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Invalid registration details!"}), 400

        full_name = data.get('full_name', '').strip()
        register_number = data.get('register_number', '').strip()
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        department = data.get('department', '').strip()
        year_of_study = data.get('year_of_study')

        if not all([
            full_name, register_number, email,
            password, department, year_of_study
        ]):
            return jsonify({
                "error": "Please fill in all required fields!"
            }), 400

        if len(password) < 6:
            return jsonify({
                "error": "Password must contain at least 6 characters!"
            }), 400

        try:
            year_of_study = int(year_of_study)
        except (ValueError, TypeError):
            return jsonify({"error": "Invalid year of study!"}), 400

        if year_of_study not in [1, 2, 3, 4]:
            return jsonify({
                "error": "Select a valid year of study!"
            }), 400

        password_hash = generate_password_hash(password)

        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
            INSERT INTO users
            (full_name, register_number, email, password_hash,
             department, year_of_study, role)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """

        values = (
            full_name, register_number, email, password_hash,
            department, year_of_study, 'STUDENT'
        )

        cursor.execute(query, values)
        connection.commit()

        return jsonify({
            "message": "Student account created successfully!"
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        if 'Duplicate entry' in str(error):
            return jsonify({
                "error": "Register number or email already exists!"
            }), 409

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 6. Login API
@app.route('/api/login', methods=['POST'])
def login():
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "error": "Please enter your login details!"
            }), 400

        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        selected_role = data.get('role', '').strip().upper()

        if not email or not password or selected_role not in [
            'STUDENT', 'LIBRARIAN'
        ]:
            return jsonify({
                "error": "Please enter valid login details!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                user_id,
                full_name,
                email,
                password_hash,
                role,
                status
            FROM users
            WHERE email = %s
        """, (email,))

        user = cursor.fetchone()

        if user is None:
            return jsonify({
                "error": "Invalid email or password!"
            }), 401

        if not check_password_hash(user['password_hash'], password):
            return jsonify({
                "error": "Invalid email or password!"
            }), 401

        if user['role'] != selected_role:
            return jsonify({
                "error": "Selected role does not match your account!"
            }), 403

        if user['role'] == 'STUDENT' and user['status'] == 'INACTIVE':
            return jsonify({
                "error": "Your account is inactive. Please contact the librarian!"
            }), 403

        return jsonify({
            "message": "Login successful!",
            "user": {
                "user_id": user['user_id'],
                "full_name": user['full_name'],
                "email": user['email'],
                "role": user['role']
            }
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 7. Get all books
@app.route('/api/books', methods=['GET'])
def get_books():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT * FROM books")
        books = cursor.fetchall()

        return jsonify(books)

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 8. Add a new book
@app.route('/api/books', methods=['POST'])
def add_book():
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data or not data.get('title') or not data.get('author'):
            return jsonify({
                "error": "Book title and author are required!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        total_copies = int(data.get('total_copies', 1))

        if total_copies < 1:
            return jsonify({
                "error": "Number of copies must be at least 1!"
            }), 400

        query = """
            INSERT INTO books
            (title, author, category, description, isbn,
             total_copies, available_copies, cover_image)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """

        values = (
            data['title'],
            data['author'],
            data.get('category'),
            data.get('description'),
            data.get('isbn') or None,
            total_copies,
            total_copies,
            data.get('cover_image') or None
        )

        cursor.execute(query, values)
        connection.commit()

        return jsonify({
            "message": "Book added successfully!"
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 9. Update book details
@app.route('/api/books/<int:book_id>', methods=['PUT'])
def update_book(book_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data or not data.get('title') or not data.get('author'):
            return jsonify({
                "error": "Book title and author are required!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT book_id FROM books WHERE book_id = %s",
            (book_id,)
        )

        if cursor.fetchone() is None:
            return jsonify({"message": "Book not found!"}), 404

        total_copies = int(data.get('total_copies', 1))

        if total_copies < 1:
            return jsonify({
                "error": "Number of copies must be at least 1!"
            }), 400

        query = """
            UPDATE books
            SET title = %s,
                author = %s,
                category = %s,
                description = %s,
                isbn = %s,
                total_copies = %s,
                available_copies = LEAST(available_copies, %s),
                cover_image = %s
            WHERE book_id = %s
        """

        values = (
            data['title'],
            data['author'],
            data.get('category'),
            data.get('description'),
            data.get('isbn') or None,
            total_copies,
            total_copies,
            data.get('cover_image') or None,
            book_id
        )

        cursor.execute(query, values)
        connection.commit()

        return jsonify({
            "message": "Book updated successfully!"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 10. Delete a book
@app.route('/api/books/<int:book_id>', methods=['DELETE'])
def delete_book(book_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "DELETE FROM books WHERE book_id = %s",
            (book_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({"message": "Book not found!"}), 404

        connection.commit()

        return jsonify({
            "message": "Book deleted successfully!"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 11. Get books borrowed by a student and recent activity
@app.route('/api/my-books/<int:student_id>', methods=['GET'])
def get_my_books(student_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                i.issue_id,
                b.book_id,
                b.title,
                b.author,
                b.category,
                b.cover_image,
                DATE_FORMAT(i.issue_date, '%d %b %Y') AS issueDate,
                DATE_FORMAT(i.due_date, '%d %b %Y') AS dueDate,
                CASE
                    WHEN i.due_date < CURDATE() THEN 'Overdue'
                    WHEN DATEDIFF(i.due_date, CURDATE()) <= 3
                        THEN 'Due Soon'
                    ELSE 'Borrowed'
                END AS status,
                LEAST(
                    100,
                    GREATEST(
                        0,
                        ROUND(
                            DATEDIFF(CURDATE(), i.issue_date) * 100 /
                            GREATEST(DATEDIFF(i.due_date, i.issue_date), 1)
                        )
                    )
                ) AS progress
            FROM issues i
            JOIN books b ON i.book_id = b.book_id
            WHERE i.student_id = %s
              AND i.status = 'ISSUED'
            ORDER BY i.due_date ASC
        """, (student_id,))

        books = cursor.fetchall()

        cursor.execute("""
            SELECT
                i.issue_id AS id,
                CONCAT(
                    b.title,
                    CASE
                        WHEN i.status = 'RETURNED'
                            THEN ' was returned'
                        ELSE ' was borrowed'
                    END
                ) AS message,
                DATE_FORMAT(
                    COALESCE(i.return_date, i.issue_date),
                    '%d %M %Y'
                ) AS date
            FROM issues i
            JOIN books b ON i.book_id = b.book_id
            WHERE i.student_id = %s
            ORDER BY COALESCE(i.return_date, i.issue_date) DESC
            LIMIT 10
        """, (student_id,))

        activity = cursor.fetchall()

        return jsonify({
            "books": books,
            "activity": activity
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 12. Renew a borrowed book by 14 days
@app.route('/api/issues/<int:issue_id>/renew', methods=['POST'])
def renew_book(issue_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT issue_id, status
            FROM issues
            WHERE issue_id = %s
        """, (issue_id,))

        issue = cursor.fetchone()

        if issue is None:
            return jsonify({"error": "Borrowing record not found!"}), 404

        if issue['status'] != 'ISSUED':
            return jsonify({
                "error": "This book is not currently issued!"
            }), 400

        cursor.execute("""
            UPDATE issues
            SET due_date = DATE_ADD(due_date, INTERVAL 14 DAY)
            WHERE issue_id = %s
        """, (issue_id,))

        cursor.execute("""
            SELECT DATE_FORMAT(due_date, '%d %b %Y') AS dueDate
            FROM issues
            WHERE issue_id = %s
        """, (issue_id,))

        result = cursor.fetchone()
        connection.commit()

        return jsonify({
            "message": "Book renewed successfully!",
            "dueDate": result['dueDate']
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 13. Return a borrowed book and calculate overdue fine
@app.route('/api/issues/<int:issue_id>/return', methods=['POST'])
def return_book(issue_id):
    connection = None
    cursor = None

    FINE_PER_DAY = 10
    GRACE_PERIOD_DAYS = 1

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                book_id,
                student_id,
                due_date,
                status,
                CURDATE() AS return_date
            FROM issues
            WHERE issue_id = %s
            FOR UPDATE
        """, (issue_id,))

        issue = cursor.fetchone()

        if issue is None:
            return jsonify({"error": "Borrowing record not found!"}), 404

        if issue['status'] != 'ISSUED':
            return jsonify({
                "error": "This book has already been returned!"
            }), 400

        overdue_days = max(
            0,
            (issue['return_date'] - issue['due_date']).days
        )

        chargeable_days = max(
            0,
            overdue_days - GRACE_PERIOD_DAYS
        )

        fine_amount = chargeable_days * FINE_PER_DAY

        cursor.execute("""
            UPDATE issues
            SET status = 'RETURNED',
                return_date = CURDATE()
            WHERE issue_id = %s
        """, (issue_id,))

        cursor.execute("""
            UPDATE books
            SET available_copies = LEAST(
                total_copies,
                available_copies + 1
            )
            WHERE book_id = %s
        """, (issue['book_id'],))

        if fine_amount > 0:
            cursor.execute("""
                INSERT INTO fines
                (issue_id, student_id, fine_amount, payment_status)
                VALUES (%s, %s, %s, 'PENDING')
                ON DUPLICATE KEY UPDATE
                    student_id = VALUES(student_id),
                    fine_amount = VALUES(fine_amount)
            """, (
                issue_id,
                issue['student_id'],
                fine_amount
            ))

        connection.commit()

        return jsonify({
            "message": "Book returned successfully!",
            "overdue_days": overdue_days,
            "grace_days": GRACE_PERIOD_DAYS,
            "chargeable_days": chargeable_days,
            "fine_amount": fine_amount,
            "payment_status": "PENDING" if fine_amount > 0 else None
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 14. Create a reservation (Student)
@app.route('/api/reservations', methods=['POST'])
def create_reservation():
    connection = None
    cursor = None

    try:
        data = request.get_json()

        student_id = data.get('student_id') if data else None
        book_id = data.get('book_id') if data else None

        if not student_id or not book_id:
            return jsonify({
                "error": "Student ID and Book ID are required!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT user_id, status
            FROM users
            WHERE user_id = %s AND role = 'STUDENT'
        """, (student_id,))

        student = cursor.fetchone()

        if not student:
            return jsonify({"error": "Student account not found!"}), 404

        if student['status'] == 'INACTIVE':
            return jsonify({"error": "Your account is inactive!"}), 403

        cursor.execute("""
            SELECT book_id, available_copies
            FROM books
            WHERE book_id = %s
            FOR UPDATE
        """, (book_id,))

        book = cursor.fetchone()

        if not book:
            return jsonify({"error": "Book not found!"}), 404

        if book['available_copies'] <= 0:
            return jsonify({
                "error": "This book is currently unavailable. Please join the waitlist."
            }), 400

        cursor.execute("""
            SELECT reservation_id
            FROM reservations
            WHERE student_id = %s
              AND book_id = %s
              AND status IN ('PENDING', 'APPROVED')
        """, (student_id, book_id))

        if cursor.fetchone():
            return jsonify({
                "error": "You already have an active reservation for this book!"
            }), 409

        cursor.execute("""
            INSERT INTO reservations
            (student_id, book_id, status)
            VALUES (%s, %s, 'PENDING')
        """, (student_id, book_id))

        reservation_id = cursor.lastrowid
        connection.commit()

        return jsonify({
            "message": "Reservation request submitted successfully!",
            "reservation_id": reservation_id,
            "status": "PENDING"
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 15. Get reservations for a student
@app.route('/api/reservations/student/<int:student_id>', methods=['GET'])
def get_student_reservations(student_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                r.reservation_id AS id,
                r.student_id,
                r.book_id,
                b.title,
                b.author,
                b.category,
                b.cover_image AS cover,
                DATE_FORMAT(
                    r.reservation_date,
                    '%d %b %Y'
                ) AS date,
                r.status
            FROM reservations r
            JOIN books b ON r.book_id = b.book_id
            WHERE r.student_id = %s
            ORDER BY r.reservation_date DESC
        """, (student_id,))

        reservations = cursor.fetchall()

        return jsonify(reservations)

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 16. Get all reservations (Librarian)
@app.route('/api/manage-reservations', methods=['GET'])
def get_all_reservations():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                r.reservation_id AS id,
                r.student_id,
                r.book_id,
                u.full_name AS student,
                u.register_number AS registerNo,
                b.title AS book,
                b.author,
                DATE_FORMAT(
                    r.reservation_date,
                    '%d %b %Y'
                ) AS requestDate,
                r.status
            FROM reservations r
            JOIN users u ON r.student_id = u.user_id
            JOIN books b ON r.book_id = b.book_id
            ORDER BY r.reservation_date DESC
        """)

        reservations = cursor.fetchall()

        return jsonify(reservations)

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            cursor.close()
            connection.close()


# 17. Update reservation status (Librarian)
@app.route('/api/reservations/<int:reservation_id>/status', methods=['PUT'])
def update_reservation_status(reservation_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()
        new_status = (
            data.get('status', '').strip().upper()
            if data else ''
        )

        if new_status not in ['APPROVED', 'REJECTED']:
            return jsonify({
                "error": "Invalid reservation status!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT reservation_id, status
            FROM reservations
            WHERE reservation_id = %s
            FOR UPDATE
        """, (reservation_id,))

        reservation = cursor.fetchone()

        if not reservation:
            return jsonify({
                "error": "Reservation not found!"
            }), 404

        if reservation['status'] != 'PENDING':
            return jsonify({
                "error": "Only pending reservations can be approved or rejected!"
            }), 400

        cursor.execute("""
            UPDATE reservations
            SET status = %s
            WHERE reservation_id = %s
        """, (new_status, reservation_id))

        connection.commit()

        return jsonify({
            "message": "Reservation status updated successfully!",
            "status": new_status
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 18. Cancel a reservation (Student)
@app.route('/api/reservations/<int:reservation_id>/cancel', methods=['POST'])
def cancel_reservation(reservation_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()
        student_id = data.get('student_id') if data else None

        if not student_id:
            return jsonify({"error": "Student ID is required!"}), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT reservation_id, status
            FROM reservations
            WHERE reservation_id = %s
              AND student_id = %s
            FOR UPDATE
        """, (reservation_id, student_id))

        reservation = cursor.fetchone()

        if not reservation:
            return jsonify({
                "error": "Reservation not found!"
            }), 404

        if reservation['status'] != 'PENDING':
            return jsonify({
                "error": "Only pending reservations can be cancelled!"
            }), 400

        cursor.execute("""
            UPDATE reservations
            SET status = 'CANCELLED'
            WHERE reservation_id = %s
        """, (reservation_id,))

        connection.commit()

        return jsonify({
            "message": "Reservation cancelled successfully!"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 19. Get all registered students (Librarian)
@app.route('/api/students', methods=['GET'])
def get_students():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                u.user_id AS id,
                u.full_name AS name,
                u.register_number AS registerNo,
                u.email,
                u.department,
                u.year_of_study AS yearOfStudy,
                u.status,
                (
                    SELECT COUNT(*)
                    FROM issues i
                    WHERE i.student_id = u.user_id
                      AND i.status = 'ISSUED'
                ) AS borrowed,
                (
                    SELECT COUNT(*)
                    FROM reservations r
                    WHERE r.student_id = u.user_id
                      AND r.status IN ('PENDING', 'APPROVED')
                ) AS reservations
            FROM users u
            WHERE u.role = 'STUDENT'
            ORDER BY u.full_name
        """)

        students = cursor.fetchall()

        return jsonify(students)

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 20. Activate or deactivate a student (Librarian)
@app.route('/api/students/<int:student_id>/status', methods=['PUT'])
def update_student_status(student_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()

        new_status = (
            data.get('status', '').strip().upper()
            if data else ''
        )

        if new_status not in ['ACTIVE', 'INACTIVE']:
            return jsonify({
                "error": "Invalid student status!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE users
            SET status = %s
            WHERE user_id = %s
              AND role = 'STUDENT'
        """, (new_status, student_id))

        if cursor.rowcount == 0:
            cursor.execute("""
                SELECT user_id, status
                FROM users
                WHERE user_id = %s
                  AND role = 'STUDENT'
            """, (student_id,))

            student = cursor.fetchone()

            if not student:
                return jsonify({
                    "error": "Student not found!"
                }), 404

        connection.commit()

        return jsonify({
            "message": "Student status updated successfully!",
            "status": new_status
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 21. Get currently issued books (Librarian)
@app.route('/api/manage-issues', methods=['GET'])
def get_manage_issues():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                i.issue_id AS id,
                u.full_name AS student,
                u.register_number AS register,
                b.book_id,
                b.title AS book,
                b.author,
                DATE_FORMAT(i.issue_date, '%Y-%m-%d') AS issueDate,
                DATE_FORMAT(i.due_date, '%Y-%m-%d') AS dueDate,
                i.status
            FROM issues i
            JOIN users u ON i.student_id = u.user_id
            JOIN books b ON i.book_id = b.book_id
            WHERE i.status = 'ISSUED'
            ORDER BY i.due_date ASC
        """)

        issues = cursor.fetchall()

        return jsonify(issues)

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 22. Issue a book (Librarian)
@app.route('/api/issues', methods=['POST'])
def issue_book():
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "error": "Invalid issue details!"
            }), 400

        student_id = data.get('student_id')
        book_id = data.get('book_id')

        if not student_id or not book_id:
            return jsonify({
                "error": "Student ID and Book ID are required!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT user_id, status
            FROM users
            WHERE user_id = %s
              AND role = 'STUDENT'
            FOR UPDATE
        """, (student_id,))

        student = cursor.fetchone()

        if not student:
            return jsonify({
                "error": "Student account not found!"
            }), 404

        if student['status'] != 'ACTIVE':
            return jsonify({
                "error": "This student account is inactive!"
            }), 403

        cursor.execute("""
            SELECT COUNT(*) AS active_books
            FROM issues
            WHERE student_id = %s
              AND status = 'ISSUED'
        """, (student_id,))

        active_books = cursor.fetchone()['active_books']

        if active_books >= 3:
            return jsonify({
                "error": (
                    "Borrowing limit reached! "
                    "A student can borrow a maximum of 3 active books."
                )
            }), 400

        cursor.execute("""
            SELECT book_id, available_copies
            FROM books
            WHERE book_id = %s
            FOR UPDATE
        """, (book_id,))

        book = cursor.fetchone()

        if not book:
            return jsonify({
                "error": "Book not found!"
            }), 404

        if book['available_copies'] <= 0:
            return jsonify({
                "error": "This book is currently unavailable!"
            }), 400

        cursor.execute("""
            SELECT issue_id
            FROM issues
            WHERE student_id = %s
              AND book_id = %s
              AND status = 'ISSUED'
        """, (student_id, book_id))

        if cursor.fetchone():
            return jsonify({
                "error": "This student already has this book issued!"
            }), 409

        cursor.execute("""
            INSERT INTO issues
            (student_id, book_id, issue_date, due_date, status)
            VALUES (
                %s,
                %s,
                CURDATE(),
                DATE_ADD(CURDATE(), INTERVAL 14 DAY),
                'ISSUED'
            )
        """, (student_id, book_id))

        issue_id = cursor.lastrowid

        cursor.execute("""
            UPDATE books
            SET available_copies = available_copies - 1
            WHERE book_id = %s
        """, (book_id,))

        cursor.execute("""
            SELECT
                DATE_FORMAT(issue_date, '%Y-%m-%d') AS issue_date,
                DATE_FORMAT(due_date, '%Y-%m-%d') AS due_date
            FROM issues
            WHERE issue_id = %s
        """, (issue_id,))

        dates = cursor.fetchone()

        connection.commit()

        return jsonify({
            "message": "Book issued successfully!",
            "issue_id": issue_id,
            "issue_date": dates['issue_date'],
            "due_date": dates['due_date'],
            "active_books": active_books + 1,
            "maximum_books": 3
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({
            "error": str(error)
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 23. Get all waitlist students (Librarian)
@app.route('/api/waitlist', methods=['GET'])
def get_waitlist():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                w.waitlist_id AS id,
                w.student_id,
                w.book_id,
                u.full_name AS student,
                u.register_number AS registerNo,
                b.title AS book,
                w.queue_position AS position,
                DATE_FORMAT(w.joined_at, '%d %b %Y') AS joined,
                w.status
            FROM waitlist w
            JOIN users u ON w.student_id = u.user_id
            JOIN books b ON w.book_id = b.book_id
            WHERE w.status IN ('WAITING', 'NOTIFIED')
            ORDER BY w.book_id, w.queue_position
        """)

        waitlist = cursor.fetchall()
        return jsonify(waitlist)

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 24. Add a student to the waitlist
@app.route('/api/waitlist', methods=['POST'])
def add_to_waitlist():
    connection = None
    cursor = None

    try:
        data = request.get_json()

        student_id = data.get('student_id') if data else None
        book_id = data.get('book_id') if data else None

        if not student_id or not book_id:
            return jsonify({
                "error": "Student ID and Book ID are required!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT user_id, status
            FROM users
            WHERE user_id = %s AND role = 'STUDENT'
        """, (student_id,))

        student = cursor.fetchone()

        if not student:
            return jsonify({"error": "Student account not found!"}), 404

        if student['status'] == 'INACTIVE':
            return jsonify({"error": "Your account is inactive!"}), 403

        cursor.execute("""
            SELECT book_id, available_copies
            FROM books
            WHERE book_id = %s
            FOR UPDATE
        """, (book_id,))

        book = cursor.fetchone()

        if not book:
            return jsonify({"error": "Book not found!"}), 404

        if book['available_copies'] > 0:
            return jsonify({
                "error": "This book is available. You can reserve it directly!"
            }), 400

        cursor.execute("""
            SELECT waitlist_id, status
            FROM waitlist
            WHERE student_id = %s AND book_id = %s
        """, (student_id, book_id))

        existing = cursor.fetchone()

        if existing and existing['status'] != 'REMOVED':
            return jsonify({
                "error": "You are already on this book's waitlist!"
            }), 409

        cursor.execute("""
            SELECT COALESCE(MAX(queue_position), 0) + 1 AS next_position
            FROM waitlist
            WHERE book_id = %s
              AND status IN ('WAITING', 'NOTIFIED')
        """, (book_id,))

        next_position = cursor.fetchone()['next_position']

        if existing:
            cursor.execute("""
                UPDATE waitlist
                SET queue_position = %s,
                    joined_at = CURRENT_TIMESTAMP,
                    status = 'WAITING'
                WHERE waitlist_id = %s
            """, (next_position, existing['waitlist_id']))
        else:
            cursor.execute("""
                INSERT INTO waitlist
                (student_id, book_id, queue_position, status)
                VALUES (%s, %s, %s, 'WAITING')
            """, (student_id, book_id, next_position))

        connection.commit()

        return jsonify({
            "message": "You have joined the waitlist successfully!",
            "position": next_position
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 25. Notify a waitlisted student
@app.route('/api/waitlist/<int:waitlist_id>/notify', methods=['PUT'])
def notify_waitlist_student(waitlist_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE waitlist
            SET status = 'NOTIFIED'
            WHERE waitlist_id = %s
              AND status = 'WAITING'
        """, (waitlist_id,))

        if cursor.rowcount == 0:
            return jsonify({
                "error": "Waiting student not found or already notified!"
            }), 404

        connection.commit()

        return jsonify({
            "message": "Student marked as notified successfully!"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 26. Remove a student from the waitlist
@app.route('/api/waitlist/<int:waitlist_id>', methods=['DELETE'])
def remove_from_waitlist(waitlist_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT book_id, queue_position, status
            FROM waitlist
            WHERE waitlist_id = %s
            FOR UPDATE
        """, (waitlist_id,))

        item = cursor.fetchone()

        if not item or item['status'] == 'REMOVED':
            return jsonify({
                "error": "Waitlist entry not found!"
            }), 404

        cursor.execute("""
            UPDATE waitlist
            SET status = 'REMOVED'
            WHERE waitlist_id = %s
        """, (waitlist_id,))

        cursor.execute("""
            UPDATE waitlist
            SET queue_position = queue_position - 1
            WHERE book_id = %s
              AND queue_position > %s
              AND status IN ('WAITING', 'NOTIFIED')
        """, (item['book_id'], item['queue_position']))

        connection.commit()

        return jsonify({
            "message": "Student removed from the waitlist successfully!"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 27. Get student dashboard details
@app.route('/api/student-dashboard/<int:student_id>', methods=['GET'])
def get_student_dashboard(student_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                (
                    SELECT COUNT(*)
                    FROM issues
                    WHERE student_id = %s
                      AND status = 'ISSUED'
                ) AS borrowed_books,

                (
                    SELECT COUNT(*)
                    FROM reservations
                    WHERE student_id = %s
                      AND status IN ('PENDING', 'APPROVED')
                ) AS reservations,

                (
                    SELECT COUNT(*)
                    FROM waitlist
                    WHERE student_id = %s
                      AND status IN ('WAITING', 'NOTIFIED')
                ) AS waiting_list,

                (
                    SELECT COUNT(*)
                    FROM notifications
                    WHERE user_id = %s
                      AND is_read = 0
                ) AS unread_notifications
        """, (student_id, student_id, student_id, student_id))

        stats = cursor.fetchone()

        cursor.execute("""
            SELECT message, detail, date
            FROM (
                SELECT
                    CASE
                        WHEN i.status = 'RETURNED'
                            THEN 'Book returned successfully'
                        ELSE 'Book borrowed successfully'
                    END AS message,
                    b.title AS detail,
                    COALESCE(i.return_date, i.issue_date) AS event_date,
                    DATE_FORMAT(
                        COALESCE(i.return_date, i.issue_date),
                        '%d %b %Y'
                    ) AS date
                FROM issues i
                JOIN books b ON i.book_id = b.book_id
                WHERE i.student_id = %s

                UNION ALL

                SELECT
                    CASE
                        WHEN r.status = 'APPROVED'
                            THEN 'Reservation approved'
                        WHEN r.status = 'REJECTED'
                            THEN 'Reservation rejected'
                        WHEN r.status = 'CANCELLED'
                            THEN 'Reservation cancelled'
                        ELSE 'Reservation request submitted'
                    END AS message,
                    b.title AS detail,
                    r.reservation_date AS event_date,
                    DATE_FORMAT(
                        r.reservation_date,
                        '%d %b %Y'
                    ) AS date
                FROM reservations r
                JOIN books b ON r.book_id = b.book_id
                WHERE r.student_id = %s
            ) AS activities
            ORDER BY event_date DESC
            LIMIT 5
        """, (student_id, student_id))

        activity = cursor.fetchall()

        return jsonify({
            "stats": stats,
            "activity": activity
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 28. Get notifications for a student
@app.route('/api/notifications/<int:user_id>', methods=['GET'])
def get_notifications(user_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                notification_id AS id,
                message,
                is_read,
                created_at
            FROM notifications
            WHERE user_id = %s
            ORDER BY created_at DESC
        """, (user_id,))

        notifications = cursor.fetchall()

        for item in notifications:
            item['is_read'] = bool(item['is_read'])
            item['created_at'] = (
                item['created_at'].strftime('%Y-%m-%d %H:%M:%S')
                if item['created_at'] else None
            )

        return jsonify(notifications)

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 29. Mark one notification as read
@app.route('/api/notifications/<int:notification_id>/read', methods=['PUT'])
def mark_notification_read(notification_id):
    connection = None
    cursor = None

    try:
        data = request.get_json() or {}
        user_id = data.get('user_id')

        if not user_id:
            return jsonify({"error": "Student ID is required!"}), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE notifications
            SET is_read = 1
            WHERE notification_id = %s
              AND user_id = %s
        """, (notification_id, user_id))

        if cursor.rowcount == 0:
            return jsonify({"error": "Notification not found!"}), 404

        connection.commit()

        return jsonify({
            "message": "Notification marked as read!"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 30. Mark all notifications as read
@app.route('/api/notifications/<int:user_id>/read-all', methods=['PUT'])
def mark_all_notifications_read(user_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE notifications
            SET is_read = 1
            WHERE user_id = %s
              AND is_read = 0
        """, (user_id,))

        connection.commit()

        return jsonify({
            "message": "All notifications marked as read!"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 31. Delete a notification
@app.route('/api/notifications/<int:notification_id>', methods=['DELETE'])
def delete_notification(notification_id):
    connection = None
    cursor = None

    try:
        data = request.get_json() or {}
        user_id = data.get('user_id')

        if not user_id:
            return jsonify({"error": "Student ID is required!"}), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            DELETE FROM notifications
            WHERE notification_id = %s
              AND user_id = %s
        """, (notification_id, user_id))

        if cursor.rowcount == 0:
            return jsonify({"error": "Notification not found!"}), 404

        connection.commit()

        return jsonify({
            "message": "Notification deleted successfully!"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# 32. Get all fines (Librarian)
@app.route('/api/fines', methods=['GET'])
def get_all_fines():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                f.fine_id,
                f.issue_id,
                f.student_id,
                u.full_name AS student_name,
                u.register_number AS register_no,
                b.title AS book_title,
                f.fine_amount,
                f.payment_status,
                DATE_FORMAT(
                    f.created_at,
                    '%d %b %Y'
                ) AS created_at,
                DATE_FORMAT(
                    f.paid_at,
                    '%d %b %Y'
                ) AS paid_at
            FROM fines f
            JOIN users u ON f.student_id = u.user_id
            JOIN issues i ON f.issue_id = i.issue_id
            JOIN books b ON i.book_id = b.book_id
            ORDER BY f.created_at DESC
        """)

        fines = cursor.fetchall()

        return jsonify(fines)

    except Exception as error:
        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()
# 33. Mark a fine as paid (Librarian)
@app.route('/api/fines/<int:fine_id>/pay', methods=['PUT'])
def mark_fine_paid(fine_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT fine_id, payment_status
            FROM fines
            WHERE fine_id = %s
            FOR UPDATE
        """, (fine_id,))

        fine = cursor.fetchone()

        if not fine:
            return jsonify({"error": "Fine record not found!"}), 404

        if fine['payment_status'] == 'PAID':
            return jsonify({"error": "This fine has already been paid!"}), 400

        cursor.execute("""
            UPDATE fines
            SET payment_status = 'PAID',
                paid_at = NOW()
            WHERE fine_id = %s
        """, (fine_id,))

        connection.commit()

        return jsonify({
            "message": "Fine marked as paid successfully!",
            "payment_status": "PAID"
        })

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({"error": str(error)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

# 34. AI Library Assistant with live MySQL book catalogue and Gemini fallback
@app.route('/api/assistant/chat', methods=['POST'])
def assistant_chat():
    connection = None
    cursor = None

    try:
        data = request.get_json() or {}
        message = data.get('message', '').strip()

        if not message:
            return jsonify({
                "error": "Please enter a message."
            }), 400

        api_key = os.getenv('GEMINI_API_KEY')

        if not api_key:
            return jsonify({
                "error": "Gemini API key is not configured."
            }), 500

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                book_id,
                title,
                author,
                category,
                available_copies,
                total_copies,
                isbn
            FROM books
            ORDER BY title
        """)

        books = cursor.fetchall()

        if books:
            books_context = "\\n\\n".join([
                (
                    f"Book ID: {book['book_id']}\\n"
                    f"Title: {book['title']}\\n"
                    f"Author: {book['author']}\\n"
                    f"Category: {book['category']}\\n"
                    f"Available Copies: {book['available_copies']}\\n"
                    f"Total Copies: {book['total_copies']}\\n"
                    f"ISBN: {book['isbn']}"
                )
                for book in books
            ])
        else:
            books_context = "No books are currently listed in the catalogue."

        client = genai.Client(api_key=api_key)

        models_to_try = [
            'gemini-3.8-flash',
            'gemini-3.5-flash-lite'
        ]

        prompt = f"""
Student's question:
{message}

Current Library Book Catalogue from MySQL:
{books_context}
"""

        system_instruction = (
            'You are LibraFlows AI Library Assistant. '
            'Help students with library-related questions, books, borrowing, '
            'reservations, returns and library services. '
            'Use the provided current MySQL book catalogue when answering '
            'questions about books. Use exact book titles, authors, categories '
            'and available copy counts from the catalogue. '
            'If available copies are zero, clearly say that the book is currently '
            'unavailable. If available copies are greater than zero, state the '
            'exact number available. '
            'If a requested book is not listed, say it was not found in the '
            'current library catalogue. '
            'Never invent book details, availability, fines or library rules. '
            'Do not claim that a reservation or borrowing has been completed. '
            'Explain how the student can perform that action through the website. '
            'Use simple English and short answers. '
            'For unrelated questions, politely explain that you can only help '
            'with library-related topics.'
        )

        response = None
        last_error = None

        for model_name in models_to_try:
            try:
                print(f"Trying Gemini model: {model_name}")

                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config={
                        'system_instruction': system_instruction
                    }
                )

                if response and response.text:
                    print(f"Gemini response received from: {model_name}")
                    break

                last_error = Exception(
                    f"{model_name} returned an empty response."
                )

            except Exception as model_error:
                last_error = model_error
                error_message = str(model_error)
                error_code = getattr(model_error, 'code', None)

                print(f"Gemini model {model_name} failed: {error_message}")

                temporary_error = (
                    error_code in [429, 500, 502, 503, 504]
                    or any(code in error_message for code in [
                        '429', '500', '502', '503', '504',
                        'RESOURCE_EXHAUSTED', 'UNAVAILABLE',
                        'high demand', 'overloaded'
                    ])
                )

                if not temporary_error:
                    raise

        if response and response.text:
            return jsonify({
                "reply": response.text
            })

        if last_error:
            raise last_error

        return jsonify({
            "error": "The AI assistant could not generate a response. Please try again."
        }), 503

    except Exception as error:
        print('Gemini API Error:', str(error))

        return jsonify({
            "error": (
                "The AI assistant is temporarily unavailable. "
                "Please try again in a moment."
            )
        }), 503

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# Start Flask application
if __name__ == '__main__':
    app.run(debug=True)
