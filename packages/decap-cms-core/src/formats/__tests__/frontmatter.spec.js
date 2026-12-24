import {
  FrontmatterInfer,
  frontmatterJSON,
  frontmatterTOML,
  frontmatterYAML,
} from '../frontmatter';

describe('Frontmatter', () => {
  describe('yaml', () => {
    it('should parse YAML with --- delimiters', () => {
      expect(
        FrontmatterInfer.fromFile('---\ntitle: YAML\ndescription: Something longer\n---\nContent'),
      ).toEqual({
        title: 'YAML',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should parse YAML with --- delimiters when it is explicitly set as the format without a custom delimiter', () => {
      expect(
        frontmatterYAML().fromFile('---\ntitle: YAML\ndescription: Something longer\n---\nContent'),
      ).toEqual({
        title: 'YAML',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should parse YAML with custom delimiters when it is explicitly set as the format with a custom delimiter', () => {
      expect(
        frontmatterYAML('~~~').fromFile(
          '~~~\ntitle: YAML\ndescription: Something longer\n~~~\nContent',
        ),
      ).toEqual({
        title: 'YAML',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should parse YAML with custom delimiters when it is explicitly set as the format with different custom delimiters', () => {
      expect(
        frontmatterYAML(['~~~', '^^^']).fromFile(
          '~~~\ntitle: YAML\ndescription: Something longer\n^^^\nContent',
        ),
      ).toEqual({
        title: 'YAML',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should parse YAML with ---yaml delimiters', () => {
      expect(
        FrontmatterInfer.fromFile(
          '---yaml\ntitle: YAML\ndescription: Something longer\n---\nContent',
        ),
      ).toEqual({
        title: 'YAML',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should overwrite any body param in the front matter', () => {
      expect(
        FrontmatterInfer.fromFile('---\ntitle: The Title\nbody: Something longer\n---\nContent'),
      ).toEqual({
        title: 'The Title',
        body: 'Content',
      });
    });

    it('should throw on duplicate frontmatter keys', () => {
      expect(() =>
        FrontmatterInfer.fromFile('---\ntitle: Hello\ntitle: World\n---\nContent'),
      ).toThrow(/Map keys must be unique/);
    });

    it('should throw on duplicate frontmatter keys with explicit YAML format', () => {
      expect(() =>
        frontmatterYAML().fromFile('---\ntitle: Hello\ntitle: World\n---\nContent'),
      ).toThrow(/Map keys must be unique/);
    });

    it('should not throw when body contains YAML-like patterns', () => {
      expect(
        FrontmatterInfer.fromFile('---\ntitle: Hello\n---\ntitle: this is not a duplicate'),
      ).toEqual({
        title: 'Hello',
        body: 'title: this is not a duplicate',
      });
    });

    it('should stringify YAML with --- delimiters', () => {
      expect(
        FrontmatterInfer.toFile({
          body: 'Some content\nOn another line',
          tags: ['front matter', 'yaml'],
          title: 'YAML',
        }),
      ).toEqual(
        [
          '---',
          'tags:',
          '  - front matter',
          '  - yaml',
          'title: YAML',
          '---',
          'Some content',
          'On another line',
        ].join('\n'),
      );
    });

    it('should stringify YAML with missing body', () => {
      expect(FrontmatterInfer.toFile({ tags: ['front matter', 'yaml'], title: 'YAML' })).toEqual(
        ['---', 'tags:', '  - front matter', '  - yaml', 'title: YAML', '---', ''].join('\n'),
      );
    });

    it('should stringify YAML with --- delimiters when it is explicitly set as the format without a custom delimiter', () => {
      expect(
        frontmatterYAML().toFile({
          body: 'Some content\nOn another line',
          tags: ['front matter', 'yaml'],
          title: 'YAML',
        }),
      ).toEqual(
        [
          '---',
          'tags:',
          '  - front matter',
          '  - yaml',
          'title: YAML',
          '---',
          'Some content',
          'On another line',
        ].join('\n'),
      );
    });

    it('should stringify YAML with --- delimiters when it is explicitly set as the format with a custom delimiter', () => {
      expect(
        frontmatterYAML('~~~').toFile({
          body: 'Some content\nOn another line',
          tags: ['front matter', 'yaml'],
          title: 'YAML',
        }),
      ).toEqual(
        [
          '~~~',
          'tags:',
          '  - front matter',
          '  - yaml',
          'title: YAML',
          '~~~',
          'Some content',
          'On another line',
        ].join('\n'),
      );
    });

    it('should stringify YAML with --- delimiters when it is explicitly set as the format with different custom delimiters', () => {
      expect(
        frontmatterYAML(['~~~', '^^^']).toFile({
          body: 'Some content\nOn another line',
          tags: ['front matter', 'yaml'],
          title: 'YAML',
        }),
      ).toEqual(
        [
          '~~~',
          'tags:',
          '  - front matter',
          '  - yaml',
          'title: YAML',
          '^^^',
          'Some content',
          'On another line',
        ].join('\n'),
      );
    });

    it('should trim last line break if added by grey-matter', () => {
      expect(
        frontmatterYAML().toFile({
          body: 'noLineBreak',
        }),
      ).toEqual('noLineBreak');
    });

    it('should not trim last line break if not added by grey-matter', () => {
      expect(
        frontmatterYAML().toFile({
          body: 'withLineBreak\n',
        }),
      ).toEqual('withLineBreak\n');
    });

    it('should keep field types', () => {
      const frontmatter = frontmatterYAML();
      const file = frontmatter.toFile({
        number: 1,
        string: 'Hello World!',
        date: new Date('2020-01-01'),
        array: ['1', new Date('2020-01-01')],
        body: 'Content',
      });
      expect(frontmatter.fromFile(file)).toEqual({
        number: 1,
        string: 'Hello World!',
        date: new Date('2020-01-01'),
        array: ['1', new Date('2020-01-01')],
        body: 'Content',
      });
    });
  });

  describe('toml', () => {
    it('should parse TOML with +++ delimiters', () => {
      expect(
        FrontmatterInfer.fromFile(
          '+++\ntitle = "TOML"\ndescription = "Front matter"\n+++\nContent',
        ),
      ).toEqual({
        title: 'TOML',
        description: 'Front matter',
        body: 'Content',
      });
    });

    it('should parse TOML with 0.5 style dates', () => {
      expect(
        FrontmatterInfer.fromFile('+++\ntitle = "TOML"\ndate = 2018-12-24\n+++\nContent'),
      ).toEqual({
        title: 'TOML',
        date: new Date('2018-12-24T00:00:00.000Z'),
        body: 'Content',
      });
    });

    it('should parse TOML with +++ delimiters when it is explicitly set as the format without a custom delimiter', () => {
      expect(
        frontmatterTOML('~~~').fromFile(
          '~~~\ntitle = "TOML"\ndescription = "Front matter"\n~~~\nContent',
        ),
      ).toEqual({
        title: 'TOML',
        description: 'Front matter',
        body: 'Content',
      });
    });

    it('should parse TOML with ---toml delimiters', () => {
      expect(
        FrontmatterInfer.fromFile(
          '---toml\ntitle = "TOML"\ndescription = "Something longer"\n---\nContent',
        ),
      ).toEqual({
        title: 'TOML',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should stringify TOML with +++ delimiters when it is explicitly set as the format without a custom delimiter', () => {
      expect(
        frontmatterTOML().toFile({
          body: 'Some content\nOn another line',
          tags: ['front matter', 'toml'],
          title: 'TOML',
        }),
      ).toEqual(
        [
          '+++',
          'tags = ["front matter", "toml"]',
          'title = "TOML"',
          '+++',
          'Some content',
          'On another line',
        ].join('\n'),
      );
    });

    it('should stringify TOML with +++ delimiters when it is explicitly set as the format with a custom delimiter', () => {
      expect(
        frontmatterTOML('~~~').toFile({
          body: 'Some content\nOn another line',
          tags: ['front matter', 'toml'],
          title: 'TOML',
        }),
      ).toEqual(
        [
          '~~~',
          'tags = ["front matter", "toml"]',
          'title = "TOML"',
          '~~~',
          'Some content',
          'On another line',
        ].join('\n'),
      );
    });

    it('should keep field types', () => {
      const frontmatter = frontmatterTOML();
      const file = frontmatter.toFile({
        number: 1,
        string: 'Hello World!',
        date: new Date('2020-01-01'),
        // in toml arrays must contain the same type
        array: ['1', new Date('2020-01-01').toISOString()],
        body: 'Content',
      });
      expect(frontmatter.fromFile(file)).toEqual({
        number: 1,
        string: 'Hello World!',
        date: new Date('2020-01-01'),
        array: ['1', new Date('2020-01-01').toISOString()],
        body: 'Content',
      });
    });
  });

  describe('json', () => {
    it('should parse JSON with { } delimiters', () => {
      expect(
        FrontmatterInfer.fromFile(
          '{\n"title": "The Title",\n"description": "Something longer"\n}\nContent',
        ),
      ).toEqual({
        title: 'The Title',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should parse JSON with { } delimiters when it is explicitly set as the format without a custom delimiter', () => {
      expect(
        frontmatterJSON().fromFile(
          '{\n"title": "The Title",\n"description": "Something longer"\n}\nContent',
        ),
      ).toEqual({
        title: 'The Title',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should parse JSON with { } delimiters when it is explicitly set as the format with a custom delimiter', () => {
      expect(
        frontmatterJSON('~~~').fromFile(
          '~~~\n"title": "The Title",\n"description": "Something longer"\n~~~\nContent',
        ),
      ).toEqual({
        title: 'The Title',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should parse JSON with ---json delimiters', () => {
      expect(
        FrontmatterInfer.fromFile(
          '---json\n{\n"title": "The Title",\n"description": "Something longer"\n}\n---\nContent',
        ),
      ).toEqual({
        title: 'The Title',
        description: 'Something longer',
        body: 'Content',
      });
    });

    it('should parse JSON with { } delimiters ending with a nested object', () => {
      expect(
        FrontmatterInfer.fromFile(
          '{\n  "title": "The Title",\n  "nested": {\n    "inside": "Inside prop"\n  }\n}\nContent',
        ),
      ).toEqual({
        title: 'The Title',
        nested: { inside: 'Inside prop' },
        body: 'Content',
      });
    });

    it('should stringify JSON with { } delimiters when it is explicitly set as the format without a custom delimiter', () => {
      expect(
        frontmatterJSON().toFile({
          body: 'Some content\nOn another line',
          tags: ['front matter', 'json'],
          title: 'JSON',
        }),
      ).toEqual(
        [
          '{',
          '"tags": [',
          '    "front matter",',
          '    "json"',
          '  ],',
          '  "title": "JSON"',
          '}',
          'Some content',
          'On another line',
        ].join('\n'),
      );
    });

    it('should stringify JSON with { } delimiters when it is explicitly set as the format with a custom delimiter', () => {
      expect(
        frontmatterJSON('~~~').toFile({
          body: 'Some content\nOn another line',
          tags: ['front matter', 'json'],
          title: 'JSON',
        }),
      ).toEqual(
        [
          '~~~',
          '"tags": [',
          '    "front matter",',
          '    "json"',
          '  ],',
          '  "title": "JSON"',
          '~~~',
          'Some content',
          'On another line',
        ].join('\n'),
      );
    });

    it('should keep field types', () => {
      const frontmatter = frontmatterJSON();
      const file = frontmatter.toFile({
        number: 1,
        string: 'Hello World!',
        // no way to represent date in JSON
        date: new Date('2020-01-01').toISOString(),
        array: ['1', new Date('2020-01-01').toISOString()],
        body: 'Content',
      });
      expect(frontmatter.fromFile(file)).toEqual({
        number: 1,
        string: 'Hello World!',
        date: new Date('2020-01-01').toISOString(),
        array: ['1', new Date('2020-01-01').toISOString()],
        body: 'Content',
      });
    });
  });

  describe('body that starts like front matter', () => {
    it('should stringify the body as is', () => {
      expect(
        FrontmatterInfer.toFile({ title: 'Post', body: '---\n\nFirst\n\n---\n\nSecond' }),
      ).toEqual('---\ntitle: Post\n---\n---\n\nFirst\n\n---\n\nSecond');
    });

    it.each([
      ['YAML', FrontmatterInfer, '---\n\nFirst paragraph\n\n---\n\nSecond paragraph'],
      ['YAML', frontmatterYAML(), '---\ntitle: Not the title\nextra: 1\n---\nText'],
      ['YAML', frontmatterYAML(), '---\n\nNo second rule'],
      ['YAML with custom delimiters', frontmatterYAML('~~~'), '~~~\ncode: 1\n~~~\nText'],
      ['TOML', frontmatterTOML(), '+++\nextra = 1\n+++\nText'],
      ['JSON', frontmatterJSON(), '{% include intro.html %}\nText'],
    ])('should read back the same entry from %s', (_format, formatter, body) => {
      const entry = { title: 'Post', body };
      expect(formatter.fromFile(formatter.toFile(entry))).toEqual(entry);
    });
  });

  describe('javascript', () => {
    afterEach(() => {
      delete global.frontmatterEvaluated;
    });

    it.each(['---js', '---JS', '---javascript', '--- javascript '])(
      'refuses %s front matter without evaluating it',
      opening => {
        const content = `${opening}\n{ title: (global.frontmatterEvaluated = true) }\n---\nContent`;

        expect(() => FrontmatterInfer.fromFile(content)).toThrow(
          'JavaScript front matter is not supported',
        );
        expect(() => frontmatterYAML().fromFile(content)).toThrow(
          'JavaScript front matter is not supported',
        );
        expect(global.frontmatterEvaluated).toBeUndefined();
      },
    );
  });
});
