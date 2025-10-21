FROM python:3.9


WORKDIR /testable


COPY ./requirements.txt /testable/requirements.txt
COPY ./README.md /testable/README.md

RUN pip install --no-cache-dir --upgrade -r /testable/requirements.txt


COPY ./app /testable/app


CMD ["fastapi", "run", "app/main.py", "--port", "80"]